const { default: JSDOMEnvironment } = require("@jest/environment-jsdom-abstract");
const jsdom = require("jsdom");

// Use Jest's browser environment with a current jsdom, independent of Jest's bundled version.
module.exports = class extends JSDOMEnvironment {
  constructor(config, context) {
    super(config, context, jsdom);
  }
};
