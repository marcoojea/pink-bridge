import type { PlainText } from "./plain.es.js";

export const PLAIN_EN: Readonly<Partial<Record<string, PlainText>>> = {
  "button-name": {
    title: "A button doesn’t say what it does",
    what: "People who can’t see the screen reach this button and have no idea what it does.",
    fix: "Give it a name that says what it does, like “Search” or “Close”.",
    example: { sense: "heard", now: "“Button”", fixed: "“Search, button”" },
  },
  "image-alt": {
    title: "An image has no description",
    what: "People who can’t see the image don’t know what it shows.",
    fix: "Write a short sentence about what it shows. If it’s only there for decoration, mark it as decorative.",
    example: { sense: "heard", now: "“Image”", fixed: "“Freshly baked loaf of bread”" },
  },
  "color-contrast": {
    title: "Some text is hard to see",
    what: "The text colour is too close to the background. It’s hard to read in bright sun or with poor eyesight.",
    fix: "Move the two colours further apart: darken one or lighten the other.",
    example: {
      sense: "seen",
      now: "Text and background look alike",
      fixed: "Text that stands out",
    },
  },
  "link-name": {
    title: "A link doesn’t say where it goes",
    what: "People who can’t see the screen hear that there’s a link, but not where it leads.",
    fix: "Add text that says where it goes.",
    example: { sense: "heard", now: "“Link”", fixed: "“See custom orders, link”" },
  },
  "heading-order": {
    title: "The headings are out of order",
    what: "People who can’t see the screen jump from heading to heading, like a table of contents. Here a level is missing, so it breaks.",
    fix: "Put the headings in order without skipping a level.",
    example: { sense: "outline", now: "Skips a level", fixed: "Heading 1, heading 2, heading 3" },
  },
  label: {
    title: "A field doesn’t say what to type",
    what: "People who can’t see the screen reach the field and don’t know what it’s asking for.",
    fix: "Put a label next to the field and link the two together.",
    example: { sense: "heard", now: "“Edit text”", fixed: "“Email address, edit text”" },
  },
  "select-name": {
    title: "A drop-down doesn’t say what it’s for",
    what: "People who can’t see the screen hear the options, but not what they’re choosing.",
    fix: "Put a label next to the drop-down and link the two together.",
    example: { sense: "heard", now: "“Drop-down”", fixed: "“Region, drop-down”" },
  },
  "html-has-lang": {
    title: "The page doesn’t say what language it’s in",
    what: "A screen reader may read it with the accent of another language.",
    fix: "State the page’s language in the code. It’s a small change.",
  },
  "document-title": {
    title: "The page has no title",
    what: "With several tabs open, you can’t tell which one this is.",
    fix: "Give it a short title that says which page it is.",
  },
  "meta-viewport": {
    title: "The page won’t let you zoom in",
    what: "People with low vision can’t pinch to make the text bigger.",
    fix: "Stop blocking zoom.",
  },
  "target-size": {
    title: "A button or link is too small",
    what: "It’s easy to miss, especially on a phone or with shaky hands.",
    fix: "Make it bigger or move it away from the others.",
  },
  "frame-title": {
    title: "Embedded content doesn’t say what it is",
    what: "People who can’t see the screen can’t tell whether it’s worth opening.",
    fix: "Give it a title, like “Map to the shop”.",
  },
  "landmark-one-main": {
    title: "Part of the page sits outside any section",
    what: "People who use a screen reader can’t jump straight to it.",
    fix: "Mark the areas of the page in the code: header, content and footer.",
  },
  region: {
    title: "Part of the page sits outside any section",
    what: "People who use a screen reader can’t jump straight to it.",
    fix: "Mark the areas of the page in the code: header, content and footer.",
  },
  "page-has-heading-one": {
    title: "The main heading is missing",
    what: "People who jump from heading to heading can’t find where the page starts.",
    fix: "Put a main heading at the start of the content.",
  },
  list: {
    title: "A list isn’t built properly",
    what: "A screen reader can’t say how many items it has.",
    fix: "Mark up the list and its items as a list in the code.",
  },
  listitem: {
    title: "A list isn’t built properly",
    what: "A screen reader can’t say how many items it has.",
    fix: "Mark up the list and its items as a list in the code.",
  },
  "qa-broken-link": {
    title: "A link doesn’t work",
    what: "It leads to a page that shows an error.",
    fix: "Fix the address or remove the link.",
  },
  "qa-page-unreachable": {
    title: "A page couldn’t be checked",
    what: "It didn’t load properly, so we don’t know whether it has problems.",
    fix: "Make sure the page opens, then check it again.",
  },
};
