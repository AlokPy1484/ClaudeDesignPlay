import type { BubbleItem, Mascot } from "./bubbles";

// Logo paths for GitHub, Notion, Unstop and Rocket.Chat are from Simple Icons (CC0).
// The Accord Project mark and the check are redrawn from the screenshot, and so is Dot.
const svg = (box: number, body: string, corner = "0 0") =>
  "data:image/svg+xml," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="${corner} ${box} ${box}">${body}</svg>`);

const github = svg(24, `<path fill="#fff" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>`);
const notion = svg(24, `<path fill="#fff" d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.139c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z"/>`);
const unstop = svg(24, `<circle cx="12" cy="12" r="11.5" fill="#fff"/><path fill="#1c4980" d="M12 0C5.394 0 0 5.394 0 12s5.394 12 12 12 12-5.394 12-12S18.606 0 12 0Zm-1.2 16.86H8.303v-1.127c-.715 1.091-1.588 1.552-2.897 1.552-2.085 0-3.248-1.2-3.248-3.333V7.248h2.509v6.182c0 1.164.533 1.722 1.6 1.722 1.224 0 2.012-.752 2.012-1.891V7.236h2.509v9.625zm8.533 0v-5.939c0-1.14-.533-1.721-1.6-1.721-1.224 0-2.012.752-2.012 1.89v5.77h-2.509V7.237h2.497V8.63c.715-1.09 1.588-1.551 2.897-1.551 2.085 0 3.249 1.2 3.249 3.333v6.449z"/>`);
const rocket = svg(24, `<path fill="#f5455c" d="M22.909 8.381c-.651-1.01-1.564-1.905-2.71-2.66-2.215-1.457-5.127-2.259-8.197-2.259-1.027 0-2.038.09-3.018.266a9.978 9.978 0 0 0-2.075-1.53C4.11.803 1.646 1.323.4 1.77a.598.598 0 0 0-.233.977c.879.907 2.332 2.698 1.974 4.327C.753 8.493 0 10.203 0 11.982c0 1.815.752 3.524 2.142 4.942.357 1.63-1.096 3.421-1.975 4.328a.597.597 0 0 0 .233.977c1.245.448 3.71.968 6.508-.427a10.031 10.031 0 0 0 2.075-1.53 17.06 17.06 0 0 0 3.018.265c3.071 0 5.983-.801 8.197-2.257 1.147-.755 2.06-1.65 2.71-2.661C23.633 14.493 24 13.28 24 12.017c.001-1.297-.366-2.508-1.091-3.636zM11.875 18.437c-1.328 0-2.594-.171-3.748-.48l-.844.81a7.716 7.716 0 0 1-1.556 1.154 6.118 6.118 0 0 1-2.2.621c.042-.074.079-.149.119-.224.844-1.553 1.073-2.948.683-4.186-1.382-1.086-2.212-2.476-2.212-3.99 0-3.476 4.369-6.294 9.757-6.294s9.757 2.818 9.757 6.294c.001 3.477-4.367 6.295-9.756 6.295zm-3.229-6.315c0 .788-.644 1.427-1.438 1.427a1.433 1.433 0 0 1-1.438-1.427c0-.788.644-1.426 1.438-1.426.794 0 1.438.638 1.438 1.426zm4.627 0c0 .788-.644 1.427-1.438 1.427a1.433 1.433 0 0 1-1.438-1.427c0-.788.644-1.426 1.438-1.426.794 0 1.438.638 1.438 1.426zm4.63 0c0 .788-.645 1.427-1.439 1.427a1.433 1.433 0 0 1-1.438-1.427c0-.788.644-1.426 1.438-1.426.794 0 1.438.638 1.438 1.426z"/>`);
const accord = svg(225, `<g fill="none" stroke="#7f9df0" stroke-width="13"><path d="M80 12h68l66 201h-64zM98 68H60L11 213h66l32-98M60 68l14 47h40"/></g>`);
const check = svg(100, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#4fe06a"/><stop offset=".4" stop-color="#0cc41c"/><stop offset="1" stop-color="#04a80f"/></linearGradient></defs><rect x="4" y="4" width="92" height="92" rx="22" fill="url(#g)"/><path fill="#fff" d="M18 47h14l14 20 26-46h14L46 87z"/>`);

// The minutes and tokens are made up for now.
export const items: BubbleItem[] = [
  {
    id: "pr-brief", logo: github, tint: "#8fa3c8",
    title: "PR Brief hackathon project plan",
    subtitle: "Saved and verified the six editable design boards in PR Brief.pen on Alok’s Mac.",
    minutes: 205, tokens: 412000,
  },
  {
    id: "content-brain", logo: notion, tint: "#b9b2a6",
    title: "Content Brain — Notion + Dot",
    subtitle: "Dec 28, 11 AM IST: first posting reminder sent; no Ready items, suggested critical-thinking draft.",
    minutes: 50, tokens: 96500,
  },
  {
    id: "design-rush", logo: unstop, tint: "#2f7fe0",
    title: "Design Rush 2027 project preparation",
    subtitle: "Checked Dec 28, 9 AM IST: no new problem statements; live timeline unchanged.",
    minutes: 135, tokens: 238000,
  },
  {
    id: "priorities", logo: check, tint: "#1fd640",
    title: "EmbeddedChat and Accord Project priorities",
    subtitle: "Completed both Dec 25 reminder schedules. Research briefs and calendar meetings delivered; both user tasks remain open pending confirmation.",
    minutes: 320, tokens: 1240000,
  },
  {
    id: "accord-meetings", logo: accord, tint: "#5b7cf0",
    title: "Accord Project weekly meeting reminders",
    subtitle: "Four Google Calendar entries verified; quiet cancellation or time-change checks scheduled through Jan 20.",
    minutes: 85, tokens: 154000,
  },
  {
    id: "research-briefings", logo: rocket, tint: "#ff3d5a",
    title: "Rocket.Chat and EmbeddedChat research briefings",
    subtitle: "Both source-linked PDF briefings delivered: EmbeddedChat contributor guide and Rocket.Chat product overview.",
    minutes: 260, tokens: 867000,
  },
  {
    id: "openmrs-vitals", logo: github, tint: "#9a86d8",
    title: "OpenMRS Vitals PR review",
    subtitle: "Two contributors report successful tests; scope clarification drafted for latest review.",
    minutes: 170, tokens: 326000,
  },
];

// Six round lobes, lit from the top left.
const lobes = [[400, 225, 155], [600, 285, 160], [655, 480, 160], [505, 635, 155], [305, 580, 158], [250, 375, 158], [453, 430, 235]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`)
  .join("");
const dot = svg(736, `<defs>
<linearGradient id="a" gradientUnits="userSpaceOnUse" x1="230" y1="130" x2="640" y2="790"><stop stop-color="#f3f5fd"/><stop offset=".55" stop-color="#e6eaf8"/><stop offset="1" stop-color="#c9d1ec"/></linearGradient>
<radialGradient id="b" gradientUnits="userSpaceOnUse" cx="262" cy="226" r="150"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="c" cx=".4" cy=".25" r=".6"><stop stop-color="#4a4a4e"/><stop offset="1" stop-color="#121214"/></radialGradient></defs>
<g fill="url(#a)">${lobes}</g><g fill="url(#b)">${lobes}</g><g fill="url(#c)"><ellipse cx="380" cy="358" rx="37" ry="55"/><ellipse cx="525" cy="358" rx="37" ry="55"/></g>`, "86 62");

export const mascot: Mascot = { label: "Dot", logo: dot, tint: "#cfd8ff" };
