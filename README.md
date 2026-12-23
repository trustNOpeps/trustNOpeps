<p align="center"><img src="assets/haammkaki-wordmark.svg" alt="haammkaki" width="100%" /></p>

# Mechanical engineering · Applied AI · Automation

I’m Muhamad Hamka, a mechanical engineering graduate from Universitas Udayana. I live in Bali and publish my work as **haammkaki**.

I build software for mechanical engineers. In FABFRAME, changing the width of a frame updates the cut list. With PumpOps, I’m interested in a question that’s easy to overlook. If a pump uses less electricity, is it still moving the same amount of water?

**[Portfolio](https://trustnopeps.github.io/trustNOpeps/)** · [LinkedIn](https://www.linkedin.com/in/muhamad-hamka/en/)

## Selected engineering work

| Project | What you can do | Code and methods |
| --- | --- | --- |
| [FABFRAME](https://trustnopeps.github.io/trustNOpeps/apps/fabframe/) | Change the frame dimensions and see how the drawing, cut list and quote change together. The checks cover individual rails and welds. The assembled frame needs a separate assessment. | [Source](apps/fabframe/) · [Case study and tests](projects/fabframe.md) |
| [PumpOps](https://trustnopeps.github.io/trustNOpeps/apps/pumpops/) | Compare energy costs at the same flow and head. Use pump and system curves to see how a change in speed affects the operating point. | [Source](apps/pumpops/) · [Method](projects/pumpops.md) |
| [Automation Engineering Lab](https://trustnopeps.github.io/trustNOpeps/apps/automation-engineering/) | Stop a conveyor, diagnose a fault and measure lost production. Step through PLC logic or tune a tank controller in separate simulations. | [Source and tests](apps/automation-engineering/) · [Case study](projects/automation-engineering.md) |
| [MECH.OS Shaft Studio](https://mech-os-shaft-studio-preview.vercel.app/studio.html) | Compare stepped and hollow shafts under load. Inspect bending, fatigue and critical speed, then export the geometry for review. | [Source](https://github.com/trustNOpeps/Mechlabs/tree/main/experiments/mech-os) · [Method](projects/mech-os-shaft.md) |
| [MachineScope](https://trustnopeps.github.io/trustNOpeps/apps/machinescope/) | Load a sensor recording, compare channels and inspect the frequency spectrum. An unusual reading is a reason to investigate. It takes more evidence to identify a fault. | [Source](https://github.com/trustNOpeps/machinescope) · [Method](projects/machinescope.md) |

## Applied AI and digital products

* **[APPLY.OS](https://apply-os-career.vercel.app/)** keeps track of job applications in your browser. You can compare keyword results with [Sentence-BERT matching](https://apply-os-career.vercel.app/matching/). You check the requirements and decide what to send. The source is private. I’ve described the approach in the [case study](projects/apply-os.md).
* **[BOURN](https://trustnopeps.github.io/trustNOpeps/bourn/)** is a prototype for planning a trip around Bali. You can put together an itinerary and estimate what it might cost. It doesn’t take bookings. [View source](https://github.com/trustNOpeps/bourn)
* **[ELSEWHERE](https://trustnopeps.github.io/trustNOpeps/apps/elsewhere/)** lets you compare options and see when a change in priorities would alter your choice. The scores reflect your preferences. They don’t predict outcomes. [Source](apps/elsewhere/) · [Case study](projects/elsewhere.md)
* **[Request Desk](https://trustnopeps.github.io/trustNOpeps/apps/request-desk/)** helps buyers prepare requests for quotations and compare offers. You can weigh a lower price against a longer wait, then export the comparison to Excel or CSV. [Source and method](https://github.com/trustNOpeps/Request-Desk)
* **[B2B Procurement Platform](projects/procurement-website.md)** follows a buyer from the product catalogue to a request for a quote. I’ve kept the company anonymous. I haven’t verified the production handover.

<details>
<summary>More engineering projects, creative work and writing</summary>

* [MechLabs](https://mechlabs-workbench.vercel.app/) turns tensile measurements into stress–strain plots and CSV files in English and Indonesian. [Source](https://github.com/trustNOpeps/Mechlabs)
* [Tensile Desk](https://trustnopeps.github.io/trustNOpeps/apps/tensile-desk/) lets you choose which points on a plot of stress against strain to use when estimating Young’s modulus. You can inspect the fit and compare specimens. It’s intended for teaching and research and has no ASTM or ISO certification. [Source](https://github.com/trustNOpeps/Tensile-Desk)
* [Mechatronics Lab](https://github.com/trustNOpeps/Mechatronics-Lab) shows how an Arduino uses an ultrasonic sensor reading to move a servo in simulation. The setup hasn’t been tested on physical hardware.
* [Tamuform Studio](https://trustnopeps.github.io/trustNOpeps/tamuform/) uses fictional guest enquiries to show how a hospitality team might manage its inbox. Authentication in production remains unverified. [Case study](projects/tamuform-studio.md)
* [VI Fieldnotes](https://vi-fieldnotes.pages.dev/) is an independent publication where I share guides to GTA VI. [Source](https://github.com/trustNOpeps/vi-fieldnotes)
* [Pixel Pad](https://trustnopeps.github.io/trustNOpeps/apps/pixel-desk/) is a pixel art editor that runs in your browser. [Little World](https://trustnopeps.github.io/trustNOpeps/apps/little-world/) is a scripted office simulation.
* [AFTER WANTING](https://trustnopeps.github.io/trustNOpeps/showroom/) brings together my clothing concepts and packaging studies.
* [Berpikir di Era AI](https://trustnopeps.github.io/trustNOpeps/book/) is a preview of my book in Indonesian about using AI while exercising your own judgement.
* My [property](projects/property-company-website.md) and [hospitality](projects/hospitality-website.md) studies explore how to organise information for prospective buyers and guests.

</details>

## How I check my work

I use AI to help write and review code. Where possible, I compare the output with a calculation I can do by hand or a signal I already know. In the MachineScope demo, for example, the synthetic signal contains a 32 Hz tone. That’s the peak I look for in the spectrum.

The engineering tools are for learning and preliminary analysis. Automated checks can catch software errors. They can’t replace physical testing, design approval or validation in production.

[Portfolio regression checks](.github/workflows/portfolio-qa.yml) · [FABFRAME test results](projects/fabframe.md) · [Project registry](projects/registry.json) · [Profile maintenance](docs/profile-maintenance.md)

<details>
<summary>Tools I use</summary>

I’ve used these tools across different projects. My experience varies from one tool to another.

**Software & data**

<img src="assets/profile/HTML.svg" alt="HTML" title="HTML" width="40" height="40"> <img src="assets/profile/CSS.svg" alt="CSS" title="CSS" width="40" height="40"> <img src="assets/profile/JavaScript.svg" alt="JavaScript" title="JavaScript" width="40" height="40"> <img src="assets/profile/TypeScript.svg" alt="TypeScript" title="TypeScript" width="40" height="40"> <img src="assets/profile/React-Dark.svg" alt="React" title="React" width="40" height="40"> <img src="assets/profile/tools/next-js.svg" alt="Next.js" title="Next.js" width="40" height="40"> <img src="assets/profile/TailwindCSS-Dark.svg" alt="Tailwind CSS" title="Tailwind CSS" width="40" height="40"> <img src="assets/profile/Python-Dark.svg" alt="Python" title="Python" width="40" height="40"> <img src="assets/profile/FastAPI.svg" alt="FastAPI" title="FastAPI" width="40" height="40"> <img src="assets/profile/tools/supabase.svg" alt="Supabase" title="Supabase" width="40" height="40"> <img src="assets/profile/PostgreSQL-Dark.svg" alt="PostgreSQL" title="PostgreSQL" width="40" height="40">

**Engineering**

<img src="assets/profile/tools/matlab.svg" alt="MATLAB" title="MATLAB" width="40" height="40"> <img src="assets/profile/tools/simulink.svg" alt="Simulink" title="Simulink" width="40" height="40"> <img src="assets/profile/Arduino.svg" alt="Arduino" title="Arduino" width="40" height="40"> <img src="assets/profile/tools/tinkercad.svg" alt="Tinkercad" title="Tinkercad" width="40" height="40">

**Design & creative**

<img src="assets/profile/Figma-Dark.svg" alt="Figma" title="Figma" width="40" height="40"> <img src="assets/profile/tools/canva.svg" alt="Canva" title="Canva" width="40" height="40"> <img src="assets/profile/tools/adobe-photoshop.svg" alt="Adobe Photoshop" title="Adobe Photoshop" width="40" height="40"> <img src="assets/profile/tools/adobe-illustrator.svg" alt="Adobe Illustrator" title="Adobe Illustrator" width="40" height="40"> <img src="assets/profile/tools/adobe-premiere-pro.svg" alt="Adobe Premiere Pro" title="Adobe Premiere Pro" width="40" height="40"> <img src="assets/profile/tools/adobe-lightroom.svg" alt="Adobe Lightroom" title="Adobe Lightroom" width="40" height="40"> <img src="assets/profile/tools/capcut.svg" alt="CapCut" title="CapCut" width="40" height="40">

**Development & AI**

<img src="assets/profile/VSCode-Dark.svg" alt="VS Code" title="VS Code" width="40" height="40"> <img src="assets/profile/Git.svg" alt="Git" title="Git" width="40" height="40"> <img src="assets/profile/Github-Dark.svg" alt="GitHub" title="GitHub" width="40" height="40"> <img src="assets/profile/Cloudflare-Dark.svg" alt="Cloudflare" title="Cloudflare" width="40" height="40"> <img src="assets/profile/tools/chatgpt.svg" alt="ChatGPT" title="ChatGPT" width="40" height="40"> <img src="assets/profile/tools/openai-codex.svg" alt="OpenAI Codex" title="OpenAI Codex" width="40" height="40"> <img src="assets/profile/tools/claude.svg" alt="Claude" title="Claude" width="40" height="40"> <img src="assets/profile/tools/gemini.svg" alt="Gemini" title="Gemini" width="40" height="40"> <img src="assets/profile/tools/lovable.svg" alt="Lovable" title="Lovable" width="40" height="40">

<details>
<summary>More tools and applications</summary>

**Infrastructure & development**

<img src="assets/profile/SQLite.svg" alt="SQLite" title="SQLite" width="40" height="40"> <img src="assets/profile/tools/gitlab.svg" alt="GitLab" title="GitLab" width="40" height="40"> <img src="assets/profile/tools/github-pages.svg" alt="GitHub Pages" title="GitHub Pages" width="40" height="40"> <img src="assets/profile/tools/render.svg" alt="Render" title="Render" width="40" height="40"> <img src="assets/profile/tools/google-antigravity.svg" alt="Google Antigravity" title="Google Antigravity" width="40" height="40">

**AI research & media**

<img src="assets/profile/tools/perplexity.svg" alt="Perplexity" title="Perplexity" width="40" height="40"> <img src="assets/profile/tools/kling-ai.svg" alt="Kling AI" title="Kling AI" width="40" height="40"> <img src="assets/profile/tools/higgsfield.svg" alt="Higgsfield" title="Higgsfield" width="40" height="40"> <img src="assets/profile/tools/google-flow.svg" alt="Google Flow" title="Google Flow" width="40" height="40"> <img src="assets/profile/tools/suno.svg" alt="Suno" title="Suno" width="40" height="40">

**Productivity & analytics**

<img src="assets/profile/tools/microsoft-word.svg" alt="Microsoft Word" title="Microsoft Word" width="40" height="40"> <img src="assets/profile/tools/microsoft-excel.svg" alt="Microsoft Excel" title="Microsoft Excel" width="40" height="40"> <img src="assets/profile/tools/microsoft-powerpoint.svg" alt="Microsoft PowerPoint" title="Microsoft PowerPoint" width="40" height="40"> <img src="assets/profile/tools/google-docs.svg" alt="Google Docs" title="Google Docs" width="40" height="40"> <img src="assets/profile/tools/google-sheets.svg" alt="Google Sheets" title="Google Sheets" width="40" height="40"> <img src="assets/profile/tools/google-analytics.svg" alt="Google Analytics" title="Google Analytics" width="40" height="40"> <img src="assets/profile/tools/google-search-console.svg" alt="Google Search Console" title="Google Search Console" width="40" height="40">

[Full icon inventory and sources](assets/profile/tools/SOURCES.md)

</details>

</details>

I’m open to remote work and collaborations in engineering, automation and applied AI. If there’s a calculation or report you repeat every week, I’d like to hear how you handle it.

[Connect on LinkedIn](https://www.linkedin.com/in/muhamad-hamka/en/).
