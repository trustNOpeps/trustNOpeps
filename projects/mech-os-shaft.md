# MECH.OS · Shaft Studio

[Open Shaft Studio FEM](https://mech-os-shaft-studio-preview.vercel.app/studio.html) · [Bahasa Indonesia](https://mech-os-shaft-studio-preview.vercel.app/studio.html?lang=id) · [Source and methods](https://github.com/trustNOpeps/Mechlabs/tree/main/experiments/mech-os/fem)

**Muhamad Hamka · Mechanical engineering and software development · Public beta**

![Gearbox example, stepped hollow shaft and computed design checks](shaft-fem.png)

## Coba dalam Bahasa Indonesia

Pilih contoh 02, lalu klik **Bandingkan**. Ubah diameter luar segmen tengah dari 60 menjadi 55 mm. Amati perubahan massa, defleksi dan faktor Goodman terhadap desain awal. Parameter contoh bersifat ilustratif. Angka ini perlu diverifikasi sebelum digunakan dalam desain nyata.

[Production checks across four viewport widths](https://github.com/trustNOpeps/Mechlabs/actions/runs/50557399281)

## From shaft geometry to a design decision

I built an offline workbench to see how bearing placement, shaft steps and torque paths change a preliminary design. Start with case 02, pin the results, then change a bearing position or a bore. Compare the resulting deflection, fatigue factor and mass. The examples are teaching studies using illustrative inputs.

A shared SI model drives two-plane beam finite elements, axial and torsional response, rotating fatigue checks and a lateral rotor model. The same dimensions generate a 3D preview, a section drawing and neutral geometry files. The CalculiX export prepares a solid model for a separate solver.

## What I checked

For a 1 m simply supported shaft with a 50 mm diameter, E = 200 GPa and a central load of 1 kN, both reactions are 500 N. The computed deflection of 0.339531 mm matches PL³/(48EI). [Numerical and browser checks](https://github.com/trustNOpeps/Mechlabs/actions/runs/50557300442) include the original workbench and the new analysis modules. [Review the implementation](https://github.com/trustNOpeps/Mechlabs/pull/6).

These calculations support preliminary comparisons. They still require verified material and bearing data, detailed local stress checks and independent validation before engineering sign-off. External CAD round trips and physical testing remain open.

---

## Original V1 case study

[Public workbench](https://mech-os-shaft-studio-preview.vercel.app/) · [Canonical source](https://github.com/trustNOpeps/Mechlabs/tree/main/experiments/mech-os)

## Problem and workflow
Preliminary mechanical shaft design needs reviewable loads, reactions, stresses and displacement before detailed analysis. The legacy central-load workspace provides a rotatable nominal cylindrical mesh, material estimate, saved studies and baseline comparison. The independent advanced workspace accepts up to 30 signed transverse point loads in two orthogonal planes, uniform solid circular geometry, material data, constant end-to-end torque, supplied concentration factors and serviceability limits.

## Method
Support reactions follow static equilibrium. Piecewise bending moments and Euler–Bernoulli displacements use exact superposition with zero displacement at both supports. Resultant bending maximum occurs at load positions or supports; displacement maxima are located by stationary-root isolation of the piecewise cubic components. The plots are sampled, not the extrema solver. Static von Mises combines maximum bending (with Kt) and constant torsional shear (with Kts); required diameter uses strength and optional displacement scaling. Diameter sensitivity holds loads and other inputs constant. Fatigue is an independent critical-section screening with explicit alternating/mean moments and torque, corrected endurance/ultimate/yield strength, Kf/Kfs and modified Goodman or Soderberg; static peak uses theoretical concentration factors. It does not infer the fatigue cycle from static forces.

References: [Beam deflection](https://eng.libretexts.org/Bookshelves/Mechanical_Engineering/Strength_of_Materials/11%3A_Beam_Deflection), [Applied Mechanics fatigue](https://mechanics.ju.se/SolidMechanics/Fatigue.html).

## Reproducible check
A 1,000 N point load at 100 mm in a 400 mm span yields opposing reactions 750 N and 250 N and maximum bending moment 75 N·m. Center-loaded fixtures reproduce the legacy formulas; two-plane superposition, displacement extrema, static and fatigue checks are tested.

## Data and reports
No account or external runtime calls. Legacy studies are browser-local. Advanced workspace uses JSON backup and restore, CSV input, CSV/JSON reports, nominal STL and print/PDF. STL has no explicit unit metadata; intended mm; not a CAD solid or manufacturing drawing. The advanced study has no autosave.

## Evidence
Merged source `57029f86b0105363ad4ddc18d51385ff44f2d92a` ([PR #4](https://github.com/trustNOpeps/Mechlabs/pull/4)). [Main CI](https://github.com/trustNOpeps/Mechlabs/actions/runs/46812945826) passed parent app build/tests, 25 numerical tests, standalone build, 12 browser tests. Production Vercel deployment `dpl_3jhttdGNaFRc6mfUrcUvFtUZuMmj` READY, existing alias. [Live acceptance](https://github.com/trustNOpeps/Mechlabs/actions/runs/46813107377) verified six runtime byte hashes and four Chromium viewports 320, 390, 768, 1440, including legacy, reactions, fatigue, JSON/CSV/STL, restore and responsive layout; screenshots and PDF were generated. This is automated evidence, not manual visual or certified engineering approval.

## Boundaries
Uniform simply supported shaft, linear elasticity and small displacements, no distributed loads/overhang, axial or thermal loading, critical speed, dynamic solver, bearing life or selection, keyways or notch geometry, fatigue life, physical validation, or certification. Stress factors and material data supplied by user. Manual Vercel deployment of canonical source; previous Git linking requires account-level GitHub login connection.
