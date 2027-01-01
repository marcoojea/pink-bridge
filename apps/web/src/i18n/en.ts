import {
  comparisonLimitationsIn,
  count,
  errorMessageFor,
  PROBLEM_TEXTS,
  ruleName,
  type AnalysisSummary,
} from "@pink-bridge/shared";
import type { Texts } from "./es.js";

/** Respuestas de la API y del cliente, por código: el mensaje que llega está en español. */
const apiErrors: Readonly<Record<string, string>> = {
  network_error: "You are offline. Check your internet connection and try again.",
  app_closed:
    "Pink Bridge is closed. Open it again and keep the text window that appears open: closing it turns Pink Bridge off.",
  invalid_response: "The server response does not have the expected format.",
  unexpected: "The server returned an unexpected response.",
  read_only: "This demo is read-only.",
  unauthorized: "You need an access token to use this server.",
  rate_limited: "You have asked for too many checks in a row. Wait a minute and try again.",
  queue_full: "There are too many checks waiting. Try again later.",
  daily_limit: "You have reached today’s limit of checks. Come back tomorrow.",
  service_full: "All of today’s free checks have been used. Come back tomorrow.",
  too_many_pages: "This service can check 3 pages at most.",
  not_found: "We could not find it. It may no longer exist.",
  validation_error: "The request is not valid. Check the details and try again.",
  report_unavailable: "The report is only available for completed checks.",
  analysis_not_completed: "Only completed checks can be compared.",
  incompatible_analyses: "Only checks of the same address can be compared.",
};
const UNEXPECTED = "Something went wrong. Try again in a moment.";

function summarySentence(summary: AnalysisSummary | null): string {
  if (summary === null) {
    return "There are no results yet.";
  }
  const { automaticFindings, needsReview, byImpact } = summary;
  if (automaticFindings === 0 && needsReview === 0) {
    return "We found no automatic problems. That does not guarantee the page is accessible: some checks need a person.";
  }
  const parts: string[] = [];
  if (automaticFindings > 0) {
    parts.push(`We found ${count(automaticFindings, "automatic problem", "automatic problems")}.`);
    const severe = byImpact.critical + byImpact.serious;
    if (severe > 0) {
      parts.push(
        `${count(severe, "is critical or serious", "are critical or serious")}. Start with ${severe === 1 ? "that one" : "those"}.`,
      );
    }
  }
  if (needsReview > 0) {
    parts.push(
      `${count(needsReview, "point also needs", "points also need")} to be reviewed by a person.`,
    );
  }
  return parts.join(" ");
}

export const en: Texts = {
  locale: "en-GB",
  impacts: {
    critical: "Critical",
    serious: "Serious",
    moderate: "Moderate",
    minor: "Minor",
    unknown: "Unclassified",
  },
  impactHelp: {
    critical: "Stops people from using that part of the page.",
    serious: "Makes it very hard to use.",
    moderate: "Gets in the way, but it can be used.",
    minor: "A small detail worth fixing.",
    unknown: "The tool could not rate how severe it is.",
  },
  statuses: {
    queued: "Queued",
    running: "In progress",
    completed: "Completed",
    failed: "Not completed",
  },
  stages: {
    validating: "Checking the address",
    preparing_browser: "Opening the page in an isolated browser",
    navigating: "Loading the page",
    running_checks: "Looking for accessibility problems",
    processing_results: "Sorting the results",
    saving_report: "Saving the check",
    completed: "Check finished",
  },
  kinds: { automatic: "Automatic problem", needs_review: "For manual review" },
  reviewStatuses: {
    pending: "Not reviewed",
    reviewed: "Reviewed",
    accepted: "Accepted, will not be fixed",
    fixed: "Fixed (not verified)",
  },
  viewports: { mobile: "mobile", tablet: "tablet", desktop: "desktop" },
  ruleTitle: (ruleId) => ruleName(ruleId, "en"),

  common: {
    backHome: "Back to the home page",
    loading: "Loading…",
    page: "Page: ",
    unexpectedError: UNEXPECTED,
    apiError: (code, message) => {
      const known = apiErrors[code];
      if (known !== undefined) {
        return known;
      }
      const translated = errorMessageFor(code, message, "en");
      return translated === message ? UNEXPECTED : translated;
    },
  },

  app: {
    description: "Pink Bridge: web accessibility audits and QA reports.",
    skip: "Skip to content",
    nav: "Main",
    check: "New check",
    history: "Checks",
    limits: "It finds some of the problems. It does not certify that a website meets the rules.",
    demo: "Demo with sample data. It is read-only: you cannot run or save anything.",
    notFoundTitle: "We could not find this page",
    notFoundText: "The address may be mistyped, or the page may no longer exist.",
  },

  access: {
    title: "Access token",
    saved: "Access token saved",
    label: "Only if the API requires it",
    save: "Save in this tab",
  },

  home: {
    title: "Can everyone use your website?",
    lead: "We show you what fails, who it affects and how to fix it. No technical words.",
    urlLabel: "Your website address",
    urlPlaceholder: "yourwebsite.com",
    urlErrors: {
      empty: "Type the address of the page you want to check.",
      invalid:
        "This does not look like a web address. Type it as you would in the browser, for example yoursite.com",
      protocol: "Only web pages can be checked. The address must start with https:// or http://",
    },
    site: "Check other pages too",
    siteHint:
      "Follows the links on your site and looks at each page on mobile, tablet and desktop. Slower. It never submits forms.",
    maxPages: (max: number): string => `Maximum number of pages (1 to ${String(max)})`,
    submitting: "Checking…",
    submit: "Check",
    noScreenshots: "Do not save screenshots",
    screenshotsHint: "Screenshots are saved only on this computer.",
    publicHint:
      "Free, no sign-up. Only people with the link to your check can see it, and it deletes itself in less than a day.",
    example: "See an example",
    opening: "Opening…",
    useIt: "Use it with my website",
    heardBefore: "People who cannot see the screen hear",
    heard: "“Button”",
    heardAfter: "and cannot tell that it is for searching.",
  },

  glossary: {
    title: "What do these words mean?",
    terms: [
      ["Check", "One look at a page at a given moment. The API calls it an “analysis”."],
      [
        "Automatic problem",
        "A failure the tool can confirm on its own, such as an image without a description.",
      ],
      [
        "For manual review",
        "Something the tool cannot decide. A person has to look at it to know whether the page passes.",
      ],
      [
        "Severity",
        "How much it gets in the way. Critical stops people from using that part; serious makes it very hard; moderate is annoying; minor is a detail.",
      ],
      [
        "Screen reader",
        "A program that reads the page aloud. It is used by blind people and people with low vision.",
      ],
      ["WCAG", "The international web accessibility guidelines. Level AA is the usual target."],
      [
        "Element",
        "A specific part of the page where the problem was found, such as a button or an image.",
      ],
      ["Selector", "A technical path that locates the element in the page code. For developers."],
      ["Technical rule", "The internal name of the axe-core check, for example image-alt."],
      [
        "Screen sizes",
        "Mobile (390 pixels), tablet (768) and desktop (1280). Each size can show different problems.",
      ],
    ],
  },

  analysis: {
    openErrorTitle: "This check could not be opened",
    openingTitle: "Opening the check",
    openingText: "One moment, we are loading the information.",
    failedTitle: "The check could not be completed",
    failedUnknown: "The check ended with an error.",
    failedHint:
      "An unfinished check does not mean the page has no problems: it could not be tested. You can try again.",
    errorCode: "Technical code:",
    checkAnother: "Check another page",
    resultsTitle: "Results of the check",
    summarySentence,
    disclaimer:
      "Pink Bridge helps you find problems. It does not certify that the page meets WCAG, and it does not replace testing with people who use assistive technology.",
    nextTitle: "What to do now",
    nextSteps: [
      "Go through the problems from top to bottom: the list starts with the most serious ones.",
      "Fix them in your project. If you use a coding assistant, download the instructions for it.",
      "Check the page again to make sure the problems are gone.",
    ],
    saveTitle: "Save or share",
    reportHtml: "Report to share (HTML)",
    reportHtmlHint: "Opens in any browser. Send it to your team.",
    reportHtmlFile: "report",
    reportJson: "Full data (JSON)",
    reportJsonHint: "For programs that need to process the results.",
    reportJsonFile: "data",
    prompts: "Instructions for a coding assistant (Markdown)",
    promptsHint: "Use them to ask Claude Code or Codex to fix the problems.",
    promptsFile: "instructions",
    downloadFailed: "The download failed. Check the access token.",
    metaUrl: "Page checked",
    metaStatus: "Status",
    metaDate: "Date",
    metaDuration: "Time taken",
    metaEngine: "Checking engine",
    progressTitle: "We are checking the page",
    progressLead:
      "It usually takes less than half a minute. A large site, or checking several pages, can take a couple of minutes or more. You do not need to do anything while you wait.",
    queued: "Queued, waiting for its turn",
    stageDone: "done",
    stageCurrent: "in progress",
    stagePending: "pending",
  },

  prompt: {
    copy: "Copy instructions for the assistant",
    copied: "Instructions copied. Paste them into Claude Code or Codex.",
    noClipboard: "This browser does not allow copying to the clipboard.",
    copyFailed: "The text could not be copied automatically.",
    copyByHand: "Select the text below and copy it with Ctrl+C or Cmd+C.",
    textLabel: "Instructions for the assistant",
    downloadHint: "Download the file with the link above.",
    fileSuffix: "agent",
    file: "FILE",
    terminalTitle: "How to use them from the terminal",
    terminalBefore: "First download the file",
    terminalMiddle:
      "Then, in the terminal and inside the folder of the project you want to fix, replace",
    terminalAfter: "with the path to that file and run one of these commands.",
    warning:
      "The instructions include text from the website that was checked. Review every change the assistant proposes before accepting it.",
  },

  summary: {
    title: "Summary in numbers",
    automatic: "Automatic problems",
    affected: "Affected parts of the page",
    review: "For manual review",
    passed: "Checks it did pass",
    hint: "The same problem can affect several parts of the page.",
    bySeverity: "By severity",
    none: "No automatic problems were found.",
  },

  findings: {
    title: "Problems found",
    loading: "Loading the list of problems…",
    none: "We found no automatic problems and no checks waiting for review.",
    intro: "Each card is a problem. Press “See how to fix it” to see where it is and what to do.",
    filters: "Show only",
    kind: "Type of problem",
    allKinds: "All",
    impact: "Severity",
    allImpacts: "All",
    rule: "Technical rule (for developers)",
    allRules: "All",
    showing: (visible, total) =>
      `Showing ${String(visible)} of ${count(total, "problem", "problems")}.`,
    noMatch: "No problems match these filters.",
    clear: "Clear filters",
    where: "Where:",
    affected: PROBLEM_TEXTS.en.affected,
    show: "See how to fix it",
    hide: "Hide",
    detailTitle: "How to fix:",
    yourReview: "Your review:",
    needsReviewHelp: PROBLEM_TEXTS.en.needsReviewHelp,
    meaning: "What it means",
    wcagTitle: "Related WCAG criterion",
    wcag: (references) =>
      `WCAG ${references}. These are the international web accessibility guidelines.`,
    noWcag: "It is not tied to a specific WCAG criterion: it is a best practice.",
    fix: "How to fix it",
    helpLink: "Read about this rule (opens in a new tab)",
    location: "Where it is",
    locationHint:
      "Each element is a specific part of the page. The selector helps you find it in the code.",
    truncated: (shown, total) => `Showing the first ${String(shown)} of ${String(total)} elements.`,
    element: (position) => `Element ${String(position)}. Selector:`,
    redacted: "Some sensitive values have been hidden.",
    footer:
      "This list shows what the check found. Your follow-up is saved separately and does not change the result.",
  },

  results: {
    ...PROBLEM_TEXTS.en,
    showing: (visible: number, total: number): string =>
      `Showing ${String(visible)} of ${count(total, "problem", "problems")}.`,
    captureHint: "Choose a number to see what’s wrong there.",
    showKeyboard: "Show the keyboard path",
    captureScroll: "Scrollable screenshot of the page",
    captureLoading: "Loading the screenshot…",
    captureFailed: "The screenshot could not be loaded.",
    captureNone: "This check has no screenshots.",
    chooseCapture: "Page and size",
    pin: (n: number, title: string): string => `${String(n)}: ${title}`,
    followUp: "Record my follow-up",
    followUpHint: "It is saved for every place where this problem appears.",
    publicHint: "This check will delete itself. Download the report if you want to keep it.",
    share: "Share report",
    includeCaptures: "Include the screenshots",
    capturesWarning:
      "Screenshots may show data from the page, such as names or prices. Look at them before you share the report.",
    downloadReport: "Download report",
    more: "More options",
    deleteCaptures: "Delete the screenshots",
    deleteHint:
      "The images from this check are deleted and can’t be recovered. The problems and your follow-up stay.",
    deleteConfirm: "Yes, delete the screenshots",
    deleteCancel: "No, keep them",
    deleting: "Deleting…",
    deleted: "The screenshots have been deleted.",
    dataTitle: "About this check",
  },

  criteria: {
    title: "Full review against WCAG 2.2",
    lead: "The automatic review only sees part of the picture. These are the 55 level A and AA criteria, with what to look at in each one. Finding no problems does not mean a criterion is met: that is your decision. The outcome is included in the report.",
    statuses: {
      pass: "Met",
      fail: "Not met",
      not_applicable: "Not applicable",
      not_checked: "Not checked",
    },
    principles: {
      "1": "1. Perceivable",
      "2": "2. Operable",
      "3": "3. Understandable",
      "4": "4. Robust",
    },
    screenReader: "Screen reader tests",
    screenReaderLead:
      "A program cannot do this: listen to the page with VoiceOver or NVDA and record what happens.",
    screenReaderSummary: "Guided tests",
    left: (left, total) =>
      left === 0 ? "All checked" : `${String(left)} of ${String(total)} not checked`,
    level: (level) => `Level ${level}`,
    automatic: "automatic review",
    start: "Check the next one",
    next: "Go to the next unchecked one",
    complete: "You have checked all 55 criteria.",
    failures: "The automatic review found:",
    doubts: "The automatic review is not sure about:",
    result: "Outcome",
    note: "Note (optional)",
    noteRequired: "Explanation (required)",
    noteHint: "What you tested and where. It is included in the report.",
    explainFailure: "Say what fails and where on the page. It is included in the report.",
    explainDiscard:
      "Problems were found for this criterion. Say why you are setting them aside. It is included in the report.",
    missingNote: "The explanation is missing. Without it the outcome cannot be justified.",
    save: "Save outcome",
    saved: "Outcome saved.",
  },

  review: {
    options: {
      pending: "I have not looked at it yet",
      reviewed: "I have reviewed it",
      accepted: "I accept it as it is, I will not fix it",
      fixed: "I have already fixed it",
    },
    title: "Your follow-up",
    hint: "It lets your team know how this problem is going. It does not change the result of the check.",
    status: "Where are you with this?",
    note: "Note (optional)",
    fixedNotice:
      "Pink Bridge does not verify on its own that the problem is fixed. To confirm it, check the page again once you have made the change.",
    saving: "Saving…",
    save: "Save my follow-up",
    saved: "Your follow-up has been saved.",
    lastSaved: "Last saved:",
  },

  history: {
    title: "Checks",
    lead: "Every check you run is saved here. You can open one, repeat it or compare two.",
    publicLead:
      "The checks you have run from this browser. They delete themselves in less than a day, sometimes sooner: download the report if you want to keep it.",
    hint: "Repeating a check creates a new one. The previous one stays as it was, so you can see how the page changes over time.",
    loading: "Loading your checks…",
    empty: "You have not checked any page yet.",
    first: "Check my first page",
    automatic: (value) => count(value, "automatic problem", "automatic problems"),
    repeat: "Repeat check",
    repeatOf: (url) => `Repeat check of ${url}`,
    comparePrevious: "Compare with previous",
    comparePreviousOf: (url, date) => `Compare with previous: ${url}, ${date}`,
    pages: "History pages",
    previous: "Previous",
    next: "Next",
    position: (page, total) => `Page ${String(page)} of ${String(total)}`,
  },

  compareForm: {
    title: "Want to see what changed?",
    hint: "Choose two completed checks of the same page. We will tell you which problems are new, which are gone and which are still there.",
    first: "First check (the older one)",
    second: "Second check (the more recent one)",
    choose: "Choose…",
    submit: "Compare",
  },

  comparison: {
    matches: {
      exact: "Same problem, same part of the page",
      approximate: "It looks like the same problem, but in another position",
    },
    affected: (value) => `${count(value, "part", "parts")} of the page affected`,
    errorTitle: "The checks could not be compared",
    backToHistory: "Back to my checks",
    loadingTitle: "Comparing the checks",
    loading: "Working out the differences…",
    title: "What changed",
    notice:
      "“Resolved” means the problem no longer appears in the most recent check. It does not mean the fix has been verified: confirm it by reviewing the page.",
    summary: "Summary of changes",
    newTitle: "New problems",
    newHint: "They are in the most recent check and were not in the previous one.",
    newEmpty: "There are no new problems.",
    resolvedTitle: "Resolved (not verified)",
    resolvedHint: "They were in the previous check and no longer appear.",
    resolvedEmpty: "No problems have stopped appearing.",
    persistentTitle: "Still there",
    persistentHint: "They appear in both checks: they have not been fixed yet.",
    persistentEmpty: "No problem is still there.",
    automaticDelta: "Change in automatic problems",
    affectedDelta: "Change in affected parts",
    limits: "Limits of this comparison",
    limitations: (fromApi) => comparisonLimitationsIn(fromApi, "en"),
  },
};
