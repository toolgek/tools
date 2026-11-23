const manifest = {
  id: "text-compare",
  type: "tool",

  status: "alpha",
  version: "0.1.0",

  name: "Text Compare",
  description: "Compare two text values.",

  properties: {
    domain: "text",
    inputs: ["string"],
    outputs: ["string"],
    operations: ["compare"]
  },

  implementation: "./tool.js",

  ui: {
    inputs: [
      {
        id: "left",
        component: "text-input",
        label: "Left"
      },
      {
        id: "right",
        component: "text-input",
        label: "Right"
      }
    ],

    actions: [
      {
        id: "run",
        component: "button",
        label: "Run",
        action: "execute"
      }
    ],

    outputs: [
      {
        id: "result",
        component: "output",
        label: "Output"
      }
    ]
  }
};

export default manifest;