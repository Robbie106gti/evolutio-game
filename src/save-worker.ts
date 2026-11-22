import { packSave } from "./save-codec.ts";

self.onmessage = ({ data }: MessageEvent<string>) => self.postMessage(packSave(data));
