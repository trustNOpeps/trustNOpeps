# Automation Engineering | Research and release positioning

Desktop research • 19 December 2026 WITA • Decision owner: project maintainer

**Name.** [ControlForge](https://www.controlforge.tools/) is a software name already in circulation. The working name creates search and attribution risk. Use the portfolio's Automation Engineering heading and owner identity for public discovery. This search does not establish trademark availability. Conduct a territory-specific search before paid branding.

**Product thesis.** A student with a shared PC should be able to predict an output, change a condition, observe the scan or trend and explain a fault to an instructor in one session. Evaluate that sequence before investing in plant connectivity. A [2026 engineering education study](https://www.mdpi.com/2227-7102/16/8/1349) combines Factory I/O, PLCSIM and TIA Portal before real equipment exercises. It motivates a separate transfer test with hardware. Its findings cannot validate this application's models or learning outcomes.

## Workflow comparison

Links identify first-party product, price, documentation or code pages. Editions are observed reference points, not a latest-version guarantee. A missing version or price means it was not established for this comparison. Prices are page snapshots in original currencies, excluding any assumptions about taxes or local terms. License summaries pertain to named components only. No vendor software was benchmarked on hardware. The learning effort and trade-offs below are judgments for a novice completing a short lab. L = guided start, M = setup or subject familiarity, H = specialist toolchain. Credibility is domain specific. PLC toolchains can provide a vendor reference for a controller, numerical packages can cross-check equations and visualizers can corroborate a workflow. None certifies the application.

| Reference | Access and effort | Users and strongest evidence | Friction for this use | Design decision |
|---|---|---|---|---|
| [TIA Portal](https://www.siemens.com/en-us/products/tia-portal/) | Vendor IDE, H | Integrators, controller and HMI engineering | Device setup | Show tag mappings before runtime |
| [S7-PLCSIM Advanced](https://www.siemens.com/en-us/products/simatic/s7-plcsim-advanced/) | Licensed simulator, H | S7 teams, virtual controllers | Target dependence | Expose scan time and state |
| [Studio 5000 Logix Designer](https://www.rockwellautomation.com/en-id/products/software/factorytalk/designsuite/studio-5000/studio-5000-logix-designer.html) | Commercial IDE, H | Logix teams, controller logic | Rockwell ecosystem | Keep tag names readable |
| [CODESYS V3](https://us.store.codesys.com/en/codesys.html) | IDE €0, runtimes separate, M | PLC developers, multi-language projects | Target management | Separate editor and execution |
| [OpenPLC Runtime v4](https://github.com/autonomy-logic/openplc-runtime) | GPLv3 or commercial, H | Educators, runnable PLC code | Runtime setup | Keep deterministic scan fixtures |
| [TwinCAT 3](https://www.beckhoff.com/en-us/products/automation/twincat/twincat-3-licensing/) | Core engineering free, runtime terms vary, H | Machine builders, PC control | Specialist setup | Display timing assumptions |
| [EcoStruxure Machine Expert](https://www.se.com/id/en/product-range/2226-ecostruxure-machine-expert-somachine/) | Vendor suite, H | OEMs, machine configuration | Hardware profiles | Document I/O conventions |
| [Simumatik](https://simumatik.com/price-plans-quotes/) | Subscription, individual noncommercial, M | Trainers, reusable component models | Plan restrictions | Reusable case configurations |
| [Visual Components](https://www.visualcomponents.com/products/manufacturing-simulation/) | Commercial, H | Layout planners, 3D manufacturing | Geometry preparation | Use clear 2D station views |
| [Tecnomatix Plant Simulation](https://www.siemens.com/en-us/products/tecnomatix/plant-simulation-software/) | Vendor suite, H | Production engineers, material flow | Model setup | Expose queues and throughput |
| [CoppeliaSim V4.11.0](https://coppeliarobotics.com/?flavor=edu) | EDU conditions, M | Robotics researchers, scene simulation | Physics setup | Separate actuator state from display |
| [Webots](https://github.com/cyberbotics/webots/blob/master/docs/guide/webots-license-agreement.md) | Generally Apache 2.0 with exceptions, M | Robotics students, sensor models | World files | Specify sensor assumptions |
| [MATLAB](https://www.mathworks.com/pricing-licensing.html) | Commercial or academic, M | Engineers, numerical computation | License and scripting | Export reproducible values |
| [Control System Toolbox](https://www.mathworks.com/help/control/) | MATLAB add-on, H | Control engineers, response analysis | Prerequisites | Report response definitions |
| [Scilab Xcos](https://www.scilab.org/about) | GPL Scilab desktop, M | Students, hybrid block models | Diagram setup | Label signal directions |
| [python-control](https://github.com/python-control/python-control) | BSD-3-Clause, M | Researchers, scripted feedback analysis | Python setup | Cross-check step traces |
| [GNU Octave](https://octave.org/about) | GPL desktop, M | Students, numerical scripts | Package selection | Publish equation fixtures |
| [FluidSIM](https://www.festo.com/us/en/e/technical-education/digital-learning/virtual-simulation-and-modeling/fluidsim-id_1663056) | Licensed education software, M | Trainers, circuit simulation | Circuit assembly | Connect pressure to force |
| [Automation Studio](https://www.famictech.com/en/Products/Automation-Studio/Professional-Edition) | Professional edition, H | Designers, fluid power and electrical co-simulation | Model complexity | Explain actuator assumptions |
| [QElectroTech](https://qelectrotech.org/test/lang-en/download.php) | Downloadable desktop, M | Drafting teams, schematics | Drawing alone cannot validate dynamics | Stable equipment IDs |
| [EPLAN Electric P8](https://www.eplan.com/us-en/products/eplan-electric-p8/) | Commercial, H | Panel designers, engineering documentation | Project conventions | Map components to BOM |
| [Ignition](https://links.inductiveautomation.com/pricing/list) | Platform USD 1,200 before modules, H | SCADA teams, tags and clients | Infrastructure | Separate alarms from events |
| [WinCC Unified](https://sieportal.siemens.com/en-ww/products-services/10360569) | Vendor engineering, H | Siemens HMI teams, visualization | Ecosystem setup | Show equipment state clearly |
| [Node-RED](https://github.com/node-red/node-red) | Open source flow editor, M | Integrators, message routing | Runtime management | Inspect message payloads locally |
| [Grafana OSS](https://grafana.com/grafana/download?edition=oss) | AGPLv3, M | Operations, time-series dashboards | Needs data source | Mark units on traces |
| [ThingsBoard 4.4+](https://thingsboard.io/community-grant-program/) | BSL 1.1, keys required, H | IoT teams, device telemetry | Licensing and deployment | Keep examples offline |
| [Arduino IDE 2](https://support.arduino.cc/hc/en-us/articles/360019833020-Download-and-install-Arduino-IDE) | Free desktop, L | Makers, sketch editing | Board packages | Provide readable generated code |
| [Arduino CLI](https://github.com/arduino/arduino-cli) | GPL-3.0, M | Embedded developers, repeatable builds | Core and library selection | Record board and compiler versions |
| [Tinkercad Circuits](https://www.tinkercad.com/circuits) | Hosted browser, L | Beginners, circuit prototyping | Supported component set | Explain pin mapping |
| [PlatformIO Core](https://github.com/platformio/platformio-core) | CLI, M | Firmware teams, project environments | Toolchains | Pin board profiles |
| [Factory I/O 2.x](https://factoryio.com/buy?prodId=4) | Siemens €158/year, Ultimate €278/year, M | PLC trainers, simulated plant and drivers | Driver choice | Model faults before external adapters |
| [Wokwi](https://wokwi.com/pricing) | Web, Community €0 public, Hobby €5.60/month annual billing, L | Makers, virtual boards | Privacy depends on plan | Keep files local |
| [Simulink](https://www.mathworks.com/pricing-licensing.html) | Commercial or academic, M | Control designers, block simulation | Solver settings | Document integration interval |

Version references for follow-up comparisons include [TIA V21](https://press.siemens.com/global/en/pressrelease/continuous-access-new-software-siemens-ends-project-upgrades-tia-portal-within-v21), [Logix 38.00.00](https://compatibility.rockwellautomation.com/GeneratedReleaseNote.aspx?pdf=0&v1=66022&v2=66022), [Node-RED 5.0.8](https://github.com/node-red/node-red/releases), [Arduino CLI 1.6.1](https://github.com/arduino/arduino-cli/releases) and [PlatformIO Core 6.2.0](https://github.com/platformio/platformio-core/releases). Check [Xcos documentation](https://help.scilab.org/docs/2027.0.0/en_US/xcos.html) against the version actually installed. No interoperability claims follow from this list.

## Standards register

Public metadata reviewed on 19 December 2026. Titles below are shortened topic descriptions. Links lead to official titles. Series entries identify selected parts. Valid denotes IEC catalogue status seen, published denotes ISO catalogue listing, listed denotes available catalogue entry without independent confirmation of lifecycle status. No paywalled clauses were relied on. These references guide terminology and review priorities.

| Official publication | Status and subject | Application boundary |
|---|---|---|
| [IEC 61131-3:2025](https://webstore.iec.ch/en/publication/68533) | Valid, ed. 4, programmable controller languages | Explain the supported subset and parser diagnostics |
| [IEC 60204-1:2016 + A1:2021](https://webstore.iec.ch/en/publication/71256) | Listed, machine electrical equipment | Physical wiring and protection require design review |
| [IEC 61508-1:2010](https://webstore.iec.ch/en/publication/5515) | Valid, ed. 2, E/E/PE functional safety principles | No SIL claim |
| [IEC 62061:2021 + A1:2024 + A2:2026](https://webstore.iec.ch/en/publication/112847) | Listed, machinery safety control systems | Model resets separately from actual safety functions |
| [ISO 13849-1:2023](https://www.iso.org/standard/73481.html) | Published ed. 4, safety-related control design | No PL calculation |
| [ISO 13850:2015](https://committee.iso.org/standard/59970.html) | Published ed. 3, revision flagged, emergency stop | Demonstrate deliberate restart only in simulation |
| [ISO 12100:2010](https://www.iso.org/standard/12100) | Published, revision flagged, machinery risk assessment | Identify foreseeable misuse |
| [ISO 1219-1:2012](https://www.iso.org/standard/60184.html) | Ed. 3 confirmed 2026, one amendment, fluid power symbols | Illustrations are explanatory |
| [ISO 4414:2010](https://www.iso.org/standard/44790.html) | Published ed. 3, pneumatic safety | Consider trapped air and loads separately |
| [ISO 4413:2010](https://www.iso.org/standard/44781.html) | Published ed. 3, hydraulic safety | Ideal force calculations exclude protective measures |
| [IEC 60617:2026 DB](https://webstore.iec.ch/en/publication/2723) | Valid, electrotechnical symbols | No redistribution of symbol database |
| [IEC 60848:2013](https://webstore.iec.ch/en/publication/3684) | Valid ed. 3, GRAFCET | Distinguish transitions from steps |
| [IEC 62443-3-3:2013](https://webstore.iec.ch/en/publication/7033) | Valid with 2014 corrigendum, system security levels | No industrial network access or security-level claim |
| [ANSI/ISA-5.1-2024](https://www.isa.org/standard/isa-5-1) | Listed, instrument symbols and identifiers | Map labels to measurements |
| [ISA-18.2-2016](https://www.isa.org/standard/isa-18-2) | Listed, process alarms | Distinguish acknowledgement from fault clearance |
| [ISA-88.00.01-2010](https://www.isa.org/standard/isa-88-00-01) | Listed, batch models and terminology | Distinguish process phases from hardware |
| [ANSI/ISA-95.00.01-2025](https://www.isa.org/standard/isa-95-00-01) | Listed, enterprise and control integration | Production metrics have no ERP connection |

An educational simulation illustrates cause and effect. Equations estimate idealized quantities. Software tests check selected implementations. Hardware validation requires independent measured trials. Regulatory acceptance depends on the installation and jurisdiction. Functional safety certification requires its own evidence and assessment. Never use a browser control to protect people or equipment.

## Commercial decision

**GO for an educational pilot. REVISE before charging. NO-GO for plant commissioning or safety sales.** Test with Indonesian vocational teachers, university lab assistants and junior technicians. Focus on short bilingual fault exercises that run before equipment access. Existing free competitors weaken a paid calculator proposition. A paid package would need instructor time savings, a local marking rubric and repeatable assessment files. Neither customer demand nor willingness to pay has been measured.

**Planning assumptions in IDR.** Keep public exercises free. Test individual packs at Rp99,000 once, an instructor cohort at Rp1,500,000 per semester and a team workshop at Rp3,000,000 per session. Quote custom offline case development separately after estimating hours. Defer recurring subscriptions until repeat use is demonstrated. These are hypothetical offers. Public source distribution rights and commercial licensing require an owner review before sale.

Illustrative incremental pilot budget at Rp100,000/hour: 40 hours authoring and QA = Rp4,000,000 upfront, 6 hours maintenance/month = Rp600,000, hosting assumed Rp0 within existing static allocation. Three-month fixed outlay Rp5,800,000. Allow Rp300,000 onboarding per cohort plus 5% transaction costs. Contribution = Rp1,125,000/cohort. Break-even is ceil(5,800,000 / 1,125,000) = 6 cohorts. Three cohorts yield Rp4,500,000 gross and a Rp2,425,000 shortfall. Eight yield Rp12,000,000 gross and Rp3,200,000 surplus. At double onboarding expense break-even rises to 8 cohorts. Excludes acquisition, taxes, pre-existing development and hardware. Collect deposits only after separately authorized terms. Budget the full fixed outlay if receipts arrive late.

### Pilot sheet to copy

1. Record anonymized role, class size, last failed exercise, existing software cost, setup minutes and purchasing authority. Ask for a concrete recent example.
2. Give participants ten minutes to run a line, induce a jam, explain the inhibited output and restore operation. Record independent completion, missed steps, help requests and any belief that clearing an alarm removes a physical hazard.
3. Compare with the same task in their usual training environment, varying task order. Ask which evidence a teacher would accept for assessment and how long marking takes.
4. Present one priced package. Ask what budget it would displace, who approves it and when. Separate compliments from a specific written pilot commitment.
5. Log participant code | baseline minutes | lab minutes | completed unaided | correct explanation | safety misunderstanding | price shown | commitment | reason declined.

Proposed thresholds for ten participants: at least eight successful explanations and recoveries, zero unresolved safety misunderstandings, median time saving at least 20% and two budget-holder commitments to proceed to a paid trial. Revise confusing cases first. Stop paid development after two rounds with no budget-holder commitment. No outreach was conducted.



