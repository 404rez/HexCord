# Credits and license

GPL v3. See [LICENSE](../LICENSE) and [pinned sources](../catalog/pins.json). HexCord was developed with OpenAI Codex. Please report issues here rather than to upstream maintainers.

- [Vencord](https://github.com/Vendicated/Vencord/tree/39263b01c71bc93d0c31dab5df4d28dfc99f29aa) supplies the runtime, settings, APIs and base plugins.
- [Endcord WordCount](https://github.com/Endcord/Endcord/tree/f25428eed516d004cef451bc67fecab687289381/src/plugins/wordCount) by rootpoi, kraethis and ewlle was adapted for Vencord's Text component, with null handling and Unicode code-point counts.
- [EvenCord's Esharq plugin folder](https://github.com/EVCORD/evencord/tree/9b8ec60f6a47f34bd9e86c4d5b38f5b171500a54/src/esharqplugins) supplied Sharp's BoldText and VaporwaveText. The ports use English command descriptions without the fork's localization dependency.
- [OpenCord's TestCord plugin folder](https://github.com/MasuRii/OpenCord/tree/05169dfdb224ba878099cc8e6754df21bf174655/src/testcordplugins) supplied the six styles, including MallCord designs. HexCord wraps those styles with Vencord's managed style lifecycle.
