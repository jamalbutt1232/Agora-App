import { describe, expect, it } from "vitest";

import * as skeleton from "../components/skeleton";
import { SKELETON_BASE } from "../components/skeleton/skeletonTheme";

describe("skeleton module", () => {
  it("exports reusable skeleton components", () => {
    expect(skeleton.Skeleton).toBeTypeOf("function");
    expect(skeleton.SkeletonCard).toBeTypeOf("function");
    expect(skeleton.SkeletonList).toBeTypeOf("function");
    expect(skeleton.SkeletonProfile).toBeTypeOf("function");
    expect(skeleton.SkeletonVoteCard).toBeTypeOf("function");
    expect(skeleton.SkeletonField).toBeTypeOf("function");
    expect(skeleton.SkeletonHome).toBeTypeOf("function");
    expect(skeleton.SkeletonFigureRow).toBeTypeOf("function");
  });

  it("uses theme base color for placeholders", () => {
    expect(SKELETON_BASE).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
});
