import type { TripJson, TripLegJson } from "../schema";
import type { LocatedLeg } from "./derive";

/**
 * Replaces or removes one leg wherever it lives, in a move or in a stay's day
 * trip. A move or day trip left with no legs goes with its last one, because
 * neither is valid empty.
 * @param {TripJson} trip - The trip to copy
 * @param {Pick<LocatedLeg, "index" | "legIndex" | "outing">} at - Where the leg is
 * @param {(leg: TripLegJson) => TripLegJson | null} change - The replacement, or null to remove it
 * @returns {TripJson} A copy carrying the change
 */
export function changeLeg(
  trip: TripJson,
  at: Pick<LocatedLeg, "index" | "legIndex" | "outing">,
  change: (leg: TripLegJson) => TripLegJson | null,
): TripJson {
  /**
   * Applies the change to one chain.
   * @param {T} chain - The move or day trip holding the leg
   * @returns {T[]} The changed chain, or nothing once it is empty
   */
  const apply = <T extends { legs: TripLegJson[] }>(chain: T): T[] => {
    const legs = chain.legs.flatMap((leg, position) =>
      position === at.legIndex ? (change(leg) ?? []) : leg,
    );
    return legs.length > 0 ? [{ ...chain, legs }] : [];
  };

  return {
    ...trip,
    steps: trip.steps.flatMap((step, index) => {
      if (index !== at.index) return [step];
      if (step.type === "move") return apply(step);
      return [
        {
          ...step,
          outings: step.outings?.flatMap((outing, position) =>
            position === at.outing ? apply(outing) : [outing],
          ),
        },
      ];
    }),
  };
}
