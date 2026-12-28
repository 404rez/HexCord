/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface OpusPacket {
    data: Uint8Array;
    /** decoded length of the packet in 48 kHz samples */
    samples: number;
}

const OGG_BOS = 0x02;
const OGG_EOS = 0x04;

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let j = 0; j < 8; j++)
        r = r & 0x80000000 ? (r << 1) ^ 0x04C11DB7 : r << 1;
    CRC_TABLE[i] = r >>> 0;
}

export function getOpusSampleCount(packet: Uint8Array) {
    const toc = packet[0];
    const config = toc >> 3;

    const frameSize = config < 12
        ? [480, 960, 1920, 2880][config & 3] // SILK
        : config < 16
            ? [480, 960][config & 1] // Hybrid
            : [120, 240, 480, 960][config & 3]; // CELT

    const frameCount = [1, 2, 2, packet[1] & 0x3F][toc & 3];

    return frameSize * frameCount;
}

export function crc32(data: Uint8Array) {
    let crc = 0;
    for (const byte of data)
        crc = (crc << 8) ^ CRC_TABLE[(crc >>> 24) ^ byte];

    return crc >>> 0;
}

function createOggPage(packets: Uint8Array[], granulePosition: number, serial: number, sequence: number, headerType: number) {
    const lacing: number[] = [];
    let bodyLength = 0;
    for (const packet of packets) {
        for (let n = packet.length; n >= 255; n -= 255)
            lacing.push(255);
        lacing.push(packet.length % 255);
        bodyLength += packet.length;
    }

    const page = new Uint8Array(27 + lacing.length + bodyLength);
    const view = new DataView(page.buffer);

    page.set([0x4F, 0x67, 0x67, 0x53]); // OggS
    page[5] = headerType;
    view.setBigUint64(6, BigInt(granulePosition), true);
    view.setUint32(14, serial, true);
    view.setUint32(18, sequence, true);
    page[26] = lacing.length;
    page.set(lacing, 27);

    let offset = 27 + lacing.length;
    for (const packet of packets) {
        page.set(packet, offset);
        offset += packet.length;
    }

    view.setUint32(22, crc32(page), true);

    return page;
}

function createOpusTags() {
    const vendor = new TextEncoder().encode("WaveForge");
    const tags = new Uint8Array(8 + 4 + vendor.length + 4);

    tags.set(new TextEncoder().encode("OpusTags"));
    new DataView(tags.buffer).setUint32(8, vendor.length, true);
    tags.set(vendor, 12);
    // comment count stays 0

    return tags;
}

export function makeOpusHead(channels = 1, preSkip = 312, inputSampleRate = 48000) {
    const head = new Uint8Array(19);
    const view = new DataView(head.buffer);
    head.set(new TextEncoder().encode("OpusHead"));
    head[8] = 1; // version
    head[9] = channels;
    view.setUint16(10, preSkip, true);
    view.setUint32(12, inputSampleRate, true);
    view.setInt16(16, 0, true); // output gain
    head[18] = 0; // channel mapping family
    return head;
}

export function buildOgg(opusHead: Uint8Array, packets: OpusPacket[]) {
    const audio = packets.filter(p => p.data.length > 0);
    if (!audio.length) throw new Error("No audio packets to write");

    const serial = (Math.random() * 0xFFFFFFFF) >>> 0;
    const pages = [
        createOggPage([opusHead], 0, serial, 0, OGG_BOS),
        createOggPage([createOpusTags()], 0, serial, 1, 0)
    ];

    let pagePackets: Uint8Array[] = [];
    let pageSegments = 0;
    let granulePosition = 0;

    for (const { data, samples } of audio) {
        const segments = Math.floor(data.length / 255) + 1;
        if (pagePackets.length && pageSegments + segments > 255) {
            pages.push(createOggPage(pagePackets, granulePosition, serial, pages.length, 0));
            pagePackets = [];
            pageSegments = 0;
        }

        pagePackets.push(data);
        pageSegments += segments;
        granulePosition += samples;
    }

    pages.push(createOggPage(pagePackets, granulePosition, serial, pages.length, OGG_EOS));

    return new Blob(pages as BlobPart[], { type: "audio/ogg; codecs=opus" });
}
