import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { Hook, HookProps, Shot } from "./Hook";
import { Story, StoryProps } from "./Story";
import { Intro } from "./Intro";

const DEFAULT_SIZE: [number, number, number] = [1920, 1080, 30];

const isRemote = (p: string) => /^https?:\/\//.test(p);

const imageSize = (src: string) =>
  new Promise<[number, number]>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve([img.naturalWidth, img.naturalHeight]);
    img.onerror = () => reject(new Error(`cannot load ${src}`));
    img.src = isRemote(src) ? src : staticFile(src);
  });

const withSizes = async (shots: Shot[]) =>
  Promise.all(
    shots.map(async (s) => (s.image && s.box ? { ...s, natural: await imageSize(s.image) } : s)),
  );

const calculateMetadata: CalculateMetadataFunction<HookProps> = async ({ props }) => {
  const [width, height, fps] = props.size ?? DEFAULT_SIZE;
  if (!props.shots?.length) throw new Error("hook.json has no shots");
  const durationInFrames = props.shots.reduce((n, s) => n + Math.round(s.seconds * fps), 0);
  return {
    width,
    height,
    fps,
    durationInFrames,
    props: { ...props, size: [width, height, fps], shots: await withSizes(props.shots) },
  };
};

const storyMetadata: CalculateMetadataFunction<StoryProps> = async ({ props }) => ({
  durationInFrames: Math.round(props.seconds * 30),
});

export const RemotionRoot = () => (
  <>
  <Composition id="Intro" component={Intro} width={1920} height={1080} fps={30} durationInFrames={270} />
  <Composition
    id="Story"
    component={Story}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1}
    defaultProps={{ base: "", seconds: 1, cards: [], relate: { from: 0, to: 0, query: "", cli: { title: "", command: "", lines: [] }, mcp: { title: "", command: "", lines: [] } }, arch: { from: 0, to: 0 }, insert: { src: "", from: 0, to: 0 } } as StoryProps}
    calculateMetadata={storyMetadata}
  />
  <Composition
    id="Hook"
    component={Hook}
    width={DEFAULT_SIZE[0]}
    height={DEFAULT_SIZE[1]}
    fps={DEFAULT_SIZE[2]}
    durationInFrames={1}
    defaultProps={{ shots: [{ seconds: 1, title: "REPLACE" }] } as HookProps}
    calculateMetadata={calculateMetadata}
  />
  </>
);
