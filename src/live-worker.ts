import { World } from "./sim.ts";
import { LivePublisher, type LiveRequest } from "./live-snapshot.ts";

let world: World;
const publisher = new LivePublisher();
self.onmessage = ({ data }: MessageEvent<LiveRequest>) => {
  if (data.type === "start") {
    world = Object.assign(new World(undefined, data.level), data.state);
    publisher.capture(world, 0, 0);
    return;
  }
  const start = performance.now();
  for (let i = 0; i < data.ticks; i++) world.step(0.1);
  self.postMessage(publisher.capture(world, data.ticks, performance.now() - start));
};
