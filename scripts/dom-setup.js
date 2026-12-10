import {JSDOM} from "jsdom";
const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>', {url: "https://fleet.test/", pretendToBeVisual: true});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.scrollTo = () => {};
