/* eslint-disable @typescript-eslint/no-explicit-any */
import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";

gsap.registerPlugin(Draggable, InertiaPlugin);

/*
 * Endless horizontal loop of panels, after GSAP's `horizontalLoop` helper.
 * Each panel slides off one edge and re-enters from the other, so the strip
 * never runs out. Dragging is mapped onto the loop's timeline and thrown
 * panels snap to the nearest one with momentum.
 */

export type LoopTimeline = gsap.core.Timeline & {
  toIndex: (index: number, vars?: gsap.TweenVars) => gsap.core.Tween | gsap.core.Timeline;
  next: (vars?: gsap.TweenVars) => gsap.core.Tween | gsap.core.Timeline;
  previous: (vars?: gsap.TweenVars) => gsap.core.Tween | gsap.core.Timeline;
  current: () => number;
  closestIndex: (setCurrent?: boolean) => number;
  draggable?: Draggable;
  cleanup: () => void;
};

type LoopConfig = {
  center?: boolean;
  draggable?: boolean;
  paused?: boolean;
  speed?: number;
  paddingRight?: number;
  onChange?: (element: HTMLElement, index: number) => void;
};

export function horizontalLoop(targets: HTMLElement[], config: LoopConfig = {}): LoopTimeline {
  const items = targets;
  const length = items.length;
  const container = items[0].parentElement as HTMLElement;
  const onChange = config.onChange;
  let lastIndex = 0;
  let curIndex = 0;
  let indexIsDirty = false;
  const pixelsPerSecond = (config.speed ?? 1) * 100;
  const snap = gsap.utils.snap(1);
  const times: number[] = [];
  const widths: number[] = [];
  const spaceBefore: number[] = [];
  const xPercents: number[] = [];
  let totalWidth = 0;
  let timeOffset = 0;
  let timeWrap: (v: number) => number = (v) => v;
  let proxy: HTMLDivElement | undefined;

  const tl = gsap.timeline({
    repeat: -1,
    paused: config.paused,
    defaults: { ease: "none" },
    onUpdate: () => {
      if (!onChange) return;
      const i = loop.closestIndex();
      if (i !== lastIndex) {
        lastIndex = i;
        onChange(items[i], i);
      }
    },
    onReverseComplete: () => {
      tl.totalTime(tl.rawTime() + tl.duration() * 100);
    },
  }) as LoopTimeline;
  const loop = tl;

  const startX = items[0].offsetLeft;

  const getTotalWidth = () =>
    items[length - 1].offsetLeft +
    (xPercents[length - 1] / 100) * widths[length - 1] -
    startX +
    spaceBefore[0] +
    items[length - 1].offsetWidth * (gsap.getProperty(items[length - 1], "scaleX") as number) +
    (config.paddingRight ?? 0);

  const populateWidths = () => {
    let b1 = container.getBoundingClientRect();
    items.forEach((el, i) => {
      widths[i] = parseFloat(gsap.getProperty(el, "width", "px") as string);
      xPercents[i] = snap(
        (parseFloat(gsap.getProperty(el, "x", "px") as string) / widths[i]) * 100 +
          (gsap.getProperty(el, "xPercent") as number),
      );
      const b2 = el.getBoundingClientRect();
      spaceBefore[i] = b2.left - (i ? b1.right : b1.left);
      b1 = b2;
    });
    gsap.set(items, { xPercent: (i: number) => xPercents[i] });
    totalWidth = getTotalWidth();
  };

  const populateOffsets = () => {
    if (!config.center) return;
    timeOffset = (tl.duration() * (container.offsetWidth / 2)) / totalWidth;
    times.forEach((_, i) => {
      times[i] = timeWrap(tl.labels[`label${i}`] + (tl.duration() * widths[i]) / 2 / totalWidth - timeOffset);
    });
  };

  const getClosest = (values: number[], value: number, wrap: number) => {
    let i = values.length;
    let closest = 1e10;
    let index = 0;
    while (i--) {
      let d = Math.abs(values[i] - value);
      if (d > wrap / 2) d = wrap - d;
      if (d < closest) {
        closest = d;
        index = i;
      }
    }
    return index;
  };

  const populateTimeline = () => {
    tl.clear();
    for (let i = 0; i < length; i++) {
      const item = items[i];
      const curX = (xPercents[i] / 100) * widths[i];
      const distanceToStart = item.offsetLeft + curX - startX + spaceBefore[0];
      const distanceToLoop = distanceToStart + widths[i] * (gsap.getProperty(item, "scaleX") as number);
      tl.to(item, { xPercent: snap(((curX - distanceToLoop) / widths[i]) * 100), duration: distanceToLoop / pixelsPerSecond }, 0)
        .fromTo(
          item,
          { xPercent: snap(((curX - distanceToLoop + totalWidth) / widths[i]) * 100) },
          { xPercent: xPercents[i], duration: (totalWidth - distanceToLoop) / pixelsPerSecond, immediateRender: false },
          distanceToLoop / pixelsPerSecond,
        )
        .add(`label${i}`, distanceToStart / pixelsPerSecond);
      times[i] = distanceToStart / pixelsPerSecond;
    }
    timeWrap = gsap.utils.wrap(0, tl.duration());
  };

  const refresh = (deep?: boolean) => {
    const progress = tl.progress();
    tl.progress(0, true);
    populateWidths();
    if (deep) populateTimeline();
    populateOffsets();
    if (deep && tl.draggable && tl.paused()) tl.time(times[curIndex], true);
    else tl.progress(progress, true);
  };
  const onResize = () => refresh(true);

  gsap.set(items, { x: 0 });
  populateWidths();
  populateTimeline();
  populateOffsets();
  window.addEventListener("resize", onResize);

  const toIndex = (target: number, vars: gsap.TweenVars = {}) => {
    let index = target;
    if (Math.abs(index - curIndex) > length / 2) index += index > curIndex ? -length : length;
    const newIndex = gsap.utils.wrap(0, length, index);
    let time = times[newIndex];
    if (time > tl.time() !== index > curIndex && index !== curIndex) {
      time += tl.duration() * (index > curIndex ? 1 : -1);
    }
    if (time < 0 || time > tl.duration()) vars.modifiers = { time: timeWrap };
    curIndex = newIndex;
    vars.overwrite = true;
    if (proxy) gsap.killTweensOf(proxy);
    return vars.duration === 0 ? tl.time(timeWrap(time)) : tl.tweenTo(time, vars);
  };

  loop.toIndex = toIndex;
  loop.closestIndex = (setCurrent?: boolean) => {
    const index = getClosest(times, tl.time(), tl.duration());
    if (setCurrent) {
      curIndex = index;
      indexIsDirty = false;
    }
    return index;
  };
  loop.current = () => (indexIsDirty ? loop.closestIndex(true) : curIndex);
  loop.next = (vars) => toIndex(loop.current() + 1, vars);
  loop.previous = (vars) => toIndex(loop.current() - 1, vars);
  tl.progress(1, true).progress(0, true);

  if (config.draggable) {
    proxy = document.createElement("div");
    const wrap = gsap.utils.wrap(0, 1);
    let ratio = 0;
    let startProgress = 0;
    let lastSnap = 0;
    let initChangeX = 0;
    let wasPlaying = false;
    const align = () => tl.progress(wrap(startProgress + (draggable.startX - draggable.x) * ratio));
    const syncIndex = () => loop.closestIndex(true);

    const draggable: Draggable = Draggable.create(proxy, {
      trigger: container,
      type: "x",
      inertia: true,
      overshootTolerance: 0,
      allowNativeTouchScrolling: true,
      onPressInit(this: any) {
        const x = this.x;
        gsap.killTweensOf(tl);
        wasPlaying = !tl.paused();
        tl.pause();
        startProgress = tl.progress();
        refresh();
        ratio = 1 / totalWidth;
        initChangeX = startProgress / -ratio - x;
        gsap.set(proxy!, { x: startProgress / -ratio });
      },
      onDrag: align,
      onThrowUpdate: align,
      snap(this: any, value: number) {
        if (Math.abs(startProgress / -ratio - this.x) < 10) return lastSnap + initChangeX;
        const time = -(value * ratio) * tl.duration();
        const wrappedTime = timeWrap(time);
        const snapTime = times[getClosest(times, wrappedTime, tl.duration())];
        let dif = snapTime - wrappedTime;
        if (Math.abs(dif) > tl.duration() / 2) dif += dif < 0 ? tl.duration() : -tl.duration();
        lastSnap = (time + dif) / tl.duration() / -ratio;
        return lastSnap;
      },
      onRelease() {
        syncIndex();
        if (draggable.isThrowing) indexIsDirty = true;
      },
      onThrowComplete() {
        syncIndex();
        if (wasPlaying) tl.play();
      },
    })[0];
    tl.draggable = draggable;
  }

  loop.closestIndex(true);
  lastIndex = curIndex;
  onChange?.(items[curIndex], curIndex);

  loop.cleanup = () => {
    window.removeEventListener("resize", onResize);
    tl.draggable?.kill();
    tl.kill();
    gsap.set(items, { clearProps: "transform" });
  };

  return loop;
}
