// TEMPORARY (test-effect: runtime): the switch that keeps the panel out of production.

// The skill replaces this with the project's deploy-environment check (a build-time constant,
// so the bundler drops the panel from production). `DEV` alone would hide it on staging,
// which are production-mode builds.
export const TEST_EFFECT_ENABLED = import.meta.env.DEV;
