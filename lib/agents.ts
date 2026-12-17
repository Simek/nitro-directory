export const SITE_URL = 'https://nitro.directory';

export const AGENT_PROMPT = `I want to use packages from the NitroUI Directory (${SITE_URL}), a registry of open-source NitroUI packages.

1. Read ${SITE_URL}/llms.txt for the package list and how to search it. For filtered JSON, fetch ${SITE_URL}/api/data?q=<keywords>&platform=<android,ios,macos,windows>.
2. Based on what I'm building, recommend the best package(s), and briefly explain why.
3. Once I confirm, install it with the package manager this project already uses, and follow the package's README on GitHub for peer dependencies and any native setup steps.`;
