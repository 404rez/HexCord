// SPDX-License-Identifier: GPL-3.0-or-later
import { FluxDispatcher } from "@webpack/common";

// Require reversible registration before touching the local event stream.
export function localFilter(filter: (event: any) => void) {
    return {
        start() {
            if (!Array.isArray(FluxDispatcher._interceptors))
                throw Error("HexCord: unsupported local dispatcher. Cannot register removable filters.");
            if (!FluxDispatcher._interceptors.includes(filter)) FluxDispatcher.addInterceptor(filter);
        },
        stop() {
            const list = FluxDispatcher._interceptors;
            const index = Array.isArray(list) ? list.indexOf(filter) : -1;
            if (index >= 0) list.splice(index, 1);
        }
    };
}
