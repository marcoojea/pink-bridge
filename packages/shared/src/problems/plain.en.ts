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
  "skip-link": {
    title: "The link to skip to the content doesn’t work",
    what: "Keyboard users press it to skip the menu, but it takes them nowhere.",
    fix: "Point it at the main content and make sure that target exists on the page.",
  },
  "nested-interactive": {
    title: "A button or link sits inside another one",
    what: "People using a keyboard or a screen reader may not be able to reach the inner one.",
    fix: "Separate them: each button or link should stand on its own.",
  },
  "landmark-unique": {
    title: "Two areas of the page have the same name",
    what: "People who can’t see the screen jump from area to area and can’t tell them apart.",
    fix: "Give each one a different name, like “Main menu” and “Footer menu”.",
  },
  "frame-tested": {
    title: "Some embedded content couldn’t be checked",
    what: "It’s a part that comes from another page, like a video or a map. We don’t know if it has problems.",
    fix: "Ask a person to check it by hand.",
  },
  "frame-title-unique": {
    title: "Two pieces of embedded content have the same name",
    what: "People who can’t see the screen don’t know which is which, for example with two videos.",
    fix: "Give each one a different title that says what it contains.",
  },
  "empty-heading": {
    title: "A heading is empty",
    what: "People who can’t see the screen reach a heading that says nothing.",
    fix: "Write the missing text or remove the heading.",
  },
  "image-redundant-alt": {
    title: "An image description repeats the text next to it",
    what: "People who can’t see the screen hear the same thing twice.",
    fix: "Leave the image description empty if the text already says it all.",
  },
  "aria-allowed-role": {
    title: "An element is presented as something it isn’t",
    what: "A screen reader may announce it wrongly and confuse the person using it.",
    fix: "Use the right element, for example a real button, or remove the “role” attribute.",
  },
  "definition-list": {
    title: "A list of terms isn’t built properly",
    what: "A screen reader can’t say which explanation goes with each term.",
    fix: "Keep only the terms and their explanations inside the list.",
  },
  "aria-valid-attr-value": {
    title: "A hint for screen readers is written wrongly",
    what: "The screen reader doesn’t understand it, so that help is lost.",
    fix: "Correct the attribute’s value. If it points to another element, check that it exists.",
  },
  "aria-prohibited-attr": {
    title: "A hint for screen readers is where it isn’t allowed",
    what: "Many screen readers ignore it, so that help is lost.",
    fix: "Remove it or put it on an element that supports it, like a button or a link.",
  },
  "form-field-multiple-labels": {
    title: "A field has several labels",
    what: "A screen reader may read only one, and the listener misses the rest.",
    fix: "Keep a single label with all the text.",
  },
  "video-caption": {
    title: "A video has no captions",
    what: "People who can’t hear, or watch with the sound off, miss what is said.",
    fix: "Add captions to the video. If it has no sound or is just decoration, it doesn’t need them.",
  },
  "scrollable-region-focusable": {
    title: "A scrolling area doesn’t work with the keyboard",
    what: "People who don’t use a mouse can’t scroll it, so they miss the hidden part.",
    fix: "Make that area reachable with the Tab key.",
  },
  "aria-hidden-focus": {
    title: "A hidden control can still be reached with the keyboard",
    what: "Screen reader users land on it and hear nothing.",
    fix: "If it is hidden, keep the focus out of it too. If it is needed, show it to everyone.",
  },
  "link-in-text-block": {
    title: "A link blends in with the text",
    what: "Only the color is different. People who don’t see colors well can’t tell it is a link.",
    fix: "Underline the links inside a text.",
  },
  "svg-img-alt": {
    title: "A drawing has no description",
    what: "People who can’t see it don’t know what it shows.",
    fix: "Write a short sentence saying what it shows. If it is just decoration, mark it as decorative.",
  },
  "role-img-alt": {
    title: "An element used as an image has no description",
    what: "People who can’t see it don’t know what it shows.",
    fix: "Write a short sentence saying what it shows. If it is just decoration, mark it as decorative.",
  },
  "input-button-name": {
    title: "A form button doesn’t say what it does",
    what: "People who can’t see the screen reach this button and don’t know what it does.",
    fix: "Give it a text that says what it does, such as “Send”.",
  },
  "aria-command-name": {
    title: "A control doesn’t say what it does",
    what: "People who can’t see the screen reach it and don’t know what it does.",
    fix: "Give it a name that says what it does.",
  },
  "aria-input-field-name": {
    title: "A field doesn’t say what to enter",
    what: "People who can’t see the screen reach the field and don’t know what to type or choose.",
    fix: "Give it a label that says what is asked for.",
  },
  "aria-dialog-name": {
    title: "A pop-up window has no name",
    what: "People who can’t see the screen don’t know which window has opened.",
    fix: "Give it a title that says what it is for.",
  },
  "aria-required-children": {
    title: "A group of controls is missing parts",
    what: "A screen reader announces it as a list or a menu, but doesn’t find what it expects inside.",
    fix: "Mark each item in the group as what it is, or remove the mark from the group.",
  },
  "aria-required-parent": {
    title: "A control is outside its group",
    what: "A screen reader can’t say which list or menu it belongs to.",
    fix: "Put it inside its group, or remove that mark.",
  },
  "label-content-name-mismatch": {
    title: "A control’s name doesn’t match what it shows",
    what: "People who use their voice say what they see, and the control doesn’t respond.",
    fix: "Make the internal name include the text on the screen.",
  },
  tabindex: {
    title: "The keyboard order is forced",
    what: "When you press Tab, the focus jumps around instead of following the page.",
    fix: "Remove that manual order and let it follow the page.",
  },
  "dialog-focus": {
    title: "The dialog opens without getting focus",
    what: "Keyboard and screen reader users don’t notice that something opened.",
    fix: "Move focus into the dialog when it opens.",
  },
  "dialog-escape": {
    title: "Escape doesn’t close the dialog",
    what: "Keyboard users may get stuck inside.",
    fix: "Let Escape close the dialog.",
  },
  "form-error-silent": {
    title: "Form errors are not announced",
    what: "People who can’t see the screen don’t know what failed or where.",
    fix: "Say which field failed and announce it.",
  },
  "reflow-horizontal-scroll": {
    title: "The page doesn’t fit a narrow screen",
    what: "With high zoom or a small phone you have to scroll sideways to read.",
    fix: "Let the content adapt to the width.",
  },
  "text-spacing-clipped": {
    title: "Text is cut off with more spacing",
    what: "People who need more space between letters or lines lose text.",
    fix: "Let the box grow with the text.",
  },
  "text-resize-clipped": {
    title: "Text is cut off when enlarged",
    what: "People who need large text can’t read all of it.",
    fix: "Let the box grow with the text.",
  },
  "keyboard-trap": {
    title: "The keyboard gets stuck",
    what: "People who don’t use a mouse get this far and can’t move on or use the rest of the page.",
    fix: "Make sure the Tab key leaves this element like any other.",
  },
  "keyboard-focus-visible": {
    title: "You can’t see where the keyboard is",
    what: "When you move with Tab, nothing changes on screen: you can’t tell what you’re about to press.",
    fix: "Give the element a clearly visible border when it gets the focus.",
  },
  "keyboard-unreachable": {
    title: "Something only works with a mouse",
    what: "It can be clicked, but Tab doesn’t reach it. People who use a keyboard can’t use it.",
    fix: "Turn it into a real button or link.",
  },
  "keyboard-order": {
    title: "The keyboard jumps backwards",
    what: "Tab moves to something that comes earlier on the page. It can confuse people going through it.",
    fix: "Order the content in the code the way it looks. If the jump makes sense, leave it.",
  },
  "qa-resource-error": {
    title: "Some of the page’s files don’t load",
    what: "An image, a style or a feature may be missing.",
    fix: "Ask whoever runs the site to fix or remove those files. The list is in the technical details.",
  },
  "qa-console-error": {
    title: "The browser reports internal errors",
    what: "You may notice nothing, or something on the page may not work.",
    fix: "Ask whoever runs the site to look into them. The list is in the technical details.",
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
