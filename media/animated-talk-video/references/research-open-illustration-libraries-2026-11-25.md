---
title: Open illustration libraries to use alongside Open Peeps
date: 2026-11-25
purpose: Choose people, scene and icon sources for short animated explainers (HTML/SVG, GSAP, HyperFrames) for a breast-cancer study aimed at women from diverse UK ethnic backgrounds.
method: Public pages read on 2026-11-25 by fetch (licence pages, LICENSE files, option tables). Nothing downloaded or installed. "Verified" means the text was read on the source page. "Claimed" means a third party said it.
sources:
  - https://www.openpeeps.com
  - https://github.com/CeamKrier/react-peeps
  - https://www.dicebear.com/licenses/
  - https://www.dicebear.com/styles/open-peeps/index.md
  - https://www.opendoodles.com/about
  - https://www.humaaans.com
  - https://healthicons.org/licenses
  - https://raw.githubusercontent.com/resolvetosavelives/healthicons/main/LICENSE
  - https://undraw.co/license
  - https://blush.design/license
  - https://blush.design/plans
  - https://illlustrations.co/license
  - https://www.drawkit.com/license
  - https://storyset.com/terms
  - https://help.streamlinehq.com/en/articles/5354376-streamline-free-license
---

# Open illustration libraries to use alongside Open Peeps

**Recommendation.** Keep Open Peeps as the people style. Add Health Icons (CC0) for clinical objects, Open Doodles (CC0) for loose props, and one icon set (Phosphor or Lucide) for interface symbols. No open set matches Open Peeps for healthcare scenes, so build scenes from Peeps plus these parts. Do not use Blush, unDraw, Storyset or DrawKit as sources for animation files.

**Open Peeps is more diverse than it looks.** The react-peeps port you are already using has 51 hair parts, including Hijab, Turban, Afro, LongAfro, BantuKnots, CornRows, Twists, buns, grey hair and surgical caps (Doc* parts), and a Wheelchair seated pose (verified from the repo folders). There is no separate headscarf part and no dedicated skin-colour prop. Skin appears to be set by the fill colour, which is not confirmed. Check this before relying on it.

## Ranked shortlist

| # | Name | Licence (checked 25 Nov 2026) | SVG / modular | Diversity | Open Peeps match | Use for us |
|---|------|------|------|------|------|------|
| 1 | Open Peeps (react-peeps port) | CC0; port code MIT | SVG; fully modular (hair, face, body, pose, accessories) | Good: hijab, turban, afro, twists, cornrows, grey hair; wheelchair | Is the style | Main characters |
| 2 | Health Icons | CC0 1.0 | SVG and PNG; icons, not characters | Not applicable; 89 "People" icons | Medium: simple line icons | Clinical objects, breast and screening symbols |
| 3 | Open Doodles | CC0 | SVG and PNG; whole scenes, not clearly layered | Mixed, small set | Very high: same author and hand-drawn feel | Props, spot art, filler scenes |
| 4 | Phosphor Icons | MIT | SVG; six weights | Not applicable | Medium | Interface and process icons |
| 5 | Lucide | ISC (a few Feather icons MIT) | SVG | Not applicable | Medium | Backup icon set |
| 6 | Humaaans | CC0 stated on its page | Sketch/Studio source; mix-and-match parts; SVG not confirmed on page | Not documented on the page | Medium: same author, flatter style | Standing and sitting full-body poses if Peeps poses are too limited |
| 7 | DiceBear Lorelei | CC0 1.0 | SVG; head-only; 48 hair variants | Skin colour option; no hijab part | Low: finer line, faces only | Face avatars for a consent or "who is involved" screen |
| 8 | Tabler / Iconoir | MIT | SVG | Not applicable | Medium | Extra icon coverage only |

## Per-library notes

### 1. Open Peeps (openpeeps.com; react-peeps port)

- **Licence, verbatim:** "Free for commercial and personal use under CC0 License." and "The library is in the public domain under the CC0 License." Credit line offered, not required: "Open Peeps by Pablo Stanley".
- **Port:** react-peeps is MIT, copyright Emre Çakır. That covers the code only; the artwork stays CC0.
- **Parts (verified from the repo):** 51 hair parts, 33 faces, 10 eyewear parts, and 65 bodies split into bust (28), sitting (11) and standing (26). Facial hair is a separate folder, not listed.
- **Diversity:** Hijab and Turban are hair parts, so a covered head is a normal option. There are also Afro, LongAfro, BantuKnots, CornRows, Twists, GrayBun and GrayMedium parts, and a face called OldAged. The Wheelchair pose gives disability representation. No explicit body-size range is documented; judge by looking at the poses.
- **Catches:** the site's "584,688 combinations" is its own claim. Skin colour is not a named prop. The full library download sits behind a Gumroad link that I did not follow.
- **Alternative route:** DiceBear's Open Peeps style (CC0 1.0) lists a smaller head set including hijab and turban, and a `mask` option with `medicalMask` and `respirator`. It outputs SVG heads and half-bodies, which is handy for quick avatars but is a remix, so the port stays the better source.

### 2. Health Icons (healthicons.org)

- **Licence, verbatim:** "The icons are in the public domain, so you can use them in any type of project, for free, with no credit needed." The repo LICENSE says the SVG and PNG icons are "in the public domain under CC0 1.0 Universal". The website code is MIT.
- **Contents:** the site counted 776 icons on 25 Nov 2026, in outline and filled styles, with 24, 48 and 64 pixel variants. The categories include People (89), Body (54), Conditions (52), Devices (76), Diagnostics (33) and Places (22).
- **Relevant icons (verified by name on the page):** Breast, Breasts, Breast Cancer, X-ray, CT Scan, Ultrasound Device, Stethoscope, Hospital Bed, Wheelchair, Syringe. Nurse, mammogram, clinic and phone icons were not confirmed, so search the site for them.
- **Catch:** a few aggregator sites list the set as MIT. The source's own pages say CC0. Either permits our use.
- **Style match:** simple monochrome icons, not hand-drawn. Draw them with the same stroke colour as the Peeps, and they will sit alongside.

### 3. Open Doodles (opendoodles.com)

- **Licence, verbatim:** "You can copy, edit, remix, share, or redraw these images for any purpose without restriction under copyright or database law (CC0 license...)." The footer says "No need to credit, license, or anything."
- **Formats:** SVG and PNG. The source is a Sketch library with layers, and there is a generator page, which I did not fetch.
- **Fit:** the strongest style match, since it is the same author and the same line. The set is mostly whole-figure scenes, so it suits props and spot illustrations better than animated characters.
- **Catch:** one third-party licence guide says it should not be redistributed as a competing pack. The official page says no such thing. Do not repackage the files as a set.

### 4. Phosphor Icons and 5. Lucide

- **Phosphor:** MIT, copyright Phosphor Icons. SVG in several weights, about 1,200 names (approximate). The duotone weight gives a light fill that would suit the hand-drawn look.
- **Lucide:** ISC, copyright Lucide Icons and Contributors; a listed group of Feather-derived icons falls under MIT. One stroke weight, easy to animate by stroke-dashoffset.
- **Catch:** both licences require the copyright notice to stay in copies of the code or substantial portions. An animation frame does not need it. Keep a credits line in the project notes.

### 6. Humaaans

- **Licence, verbatim:** "CC0 Free for commercial or personal use by Pablo Stanley." Two third-party pages gave other licences (CC BY, CC BY-NC); neither is the official page, so use the author's page.
- **Parts:** "Change the hairdos, tops, and pants." The page offers Sketch and InVision Studio sources through Gumroad, and I could not confirm SVG downloads or diversity options from the page.
- **Fit:** useful if Open Peeps poses are not enough, but a different, flatter style that will look odd beside Peeps in the same scene.

### 7. DiceBear styles

DiceBear's own code is MIT. Each artist picks the licence for their style, so check each one. All options below come from the style option tables.

| Style | Licence | Notes |
|---|---|---|
| Lorelei | CC0 1.0 | Heads only; skin colour option; no hijab part, hair accessories include flowers |
| Notionists | CC0 1.0 | Black-line half-bodies with hand gestures and a phone; no skin option, no hijab or turban |
| Micah | CC BY 4.0 | Has a `turban` hair option and a skin base colour; needs attribution |
| Personas | CC BY 4.0 | Draftbit; skin colour and cap/beanie options; needs attribution |
| Big Ears | CC BY 4.0 | Heads only; no headwear |
| Avataaars | "Free for personal and commercial use" (artist's terms) | Has hijab and turban; MIT generator code; the artwork licence page could not be loaded, so treat as unverified |

- **Verdict:** Lorelei and Notionists are the useful CC0 ones. Notionists is the closest to a "Notion-style" avatar, but it carries no skin tone or covered-head option, which fails our diversity need. Use the Peeps instead.
- **Catch:** the DiceBear HTTP API adds a dependency; render locally from the npm packages instead.

### 8. Tabler, Iconoir

Both MIT (Tabler 2020 to 2026, Paweł Kuna; Iconoir 2021, Luca Burgio). Take icons from these only if Phosphor and Lucide lack one.

## Do not use as sources

- **Blush.** Its licence says "You can't re-sell, or re-distribute Blush Illustrations", and bars a competing service. Its plans page says the paid plan unlocks "SVG format (vector!)" and control of "every layer". So the free tier appears to lack SVG and layers, which is what we need for animation. Pages did not show which collections are free. Get Open Peeps and Humaaans from their own sites instead.
- **unDraw.** No credit needed, but no compiling "in packs", and it "explicitly prohibits" use for training or developing AI. Gives no layers or people parts.
- **Storyset.** Free use needs credit to the site unless you hold a Flaticon Premium subscription, and the terms bar distributing the content in any "library" or "set". Do not use it.
- **DrawKit.** Free packs exist, but its licence bars sale or redistribution as a compilation and AI training, and Pro collections are paid. It has health packs, which is a lure; skip it.
- **illlustrations.co.** Only its "Legacy" packs are CC0; the premium and builder assets need its licence, and Long Heads and Croods v2 are freemium. Use a CC0 pack only if you confirm it is marked CC0.
- **ManyPixels, Iradesign.** Free (ManyPixels) or "MIT" (Iradesign, scope unclear). Neither offers modular parts, and there is no clear reason to prefer them over the CC0 sets above.
- **Streamline Free.** Its official help page says attribution is required with a link to streamlinehq.com; the licence page itself returned HTTP 429 when I fetched it, so I read this from a search result. Skip unless you accept visible credit.
- **OpenMoji.** CC BY-SA 4.0: attribution plus share-alike. Not suitable for a consented study video without legal review.

## Gaps and checks

- **Healthcare scenes.** I found no open set of hospital, nurse, clinic, laptop or paperwork scenes in a hand-drawn style. Search results gave only premium, attribution-required or unlicensed material (Vecteezy, Getillustrations, Icons8, MonsterONE). Compose scenes in HyperFrames from Peeps (Doc* poses, caps, Paper and Device bust poses), Health Icons and simple SVG shapes.
- **Big Heads.** The GitHub URL I tried returned 404, and I found no primary licence page. A third-party package says MIT. Unverified; skip.
- **Not tested.** I did not render any library. Check the Hijab and Turban parts by eye, and check older-woman and larger-body coverage by eye before committing to the Peeps for the whole cast.
