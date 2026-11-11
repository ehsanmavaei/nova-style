/** @type {import('@lhci/cli').LHCI.Api.ClientOptions} */
module.exports = {
  ci: {
    collect: {
      numberOfRuns: 1,
      startServerCommand: "npm run start:prod-stack",
      startServerReadyPattern: "Ready",
      startServerReadyUrl: "http://127.0.0.1:3000/api/health",
      startServerReadyTimeout: 180_000,
      url: [
        "http://127.0.0.1:3000/",
        "http://127.0.0.1:3000/c/lebas-zanane",
        "http://127.0.0.1:3000/p/shomiz-sade-kremi",
      ],
      settings: {
        formFactor: "mobile",
        screenEmulation: { mobile: true, width: 375, height: 812, deviceScaleFactor: 2 },
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
      },
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};
