/* =====================================================================
   prompts.js — Gemini / ChatGPT-র জন্য সম্পূর্ণ Design Prompt (v1.2: কাউন্টারের প্রোফাইল-ভিত্তিক)
   - কাউন্টারের নাম, Emblem-এর অক্ষর, ফোন ও ঠিকানা Account details (profile.js) থেকে আসে; মাপ config.js থেকে
   - লোগো না থাকলে Gold Emblem AI নিজে তৈরি করবে (Reference Image লাগবে না); নিজের লোগো থাকলে সেটি Attach করে হুবহু বসাতে বলা হয় (v1.3)
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});

  function ratioText(w, h) {
    return (w / h).toFixed(2) + ":1";
  }

  /* গুরুত্বপূর্ণ: Prompt-এর ইংরেজি লেখা ইচ্ছাকৃতভাবে ইংরেজিতেই — ChatGPT এভাবে সবচেয়ে ভালো বোঝে। */

  function mandatoryBlock(a) {
    const lines = [a.name, "", "Online Ticket Booking Number:", "", "WhatsApp Logo + " + a.whatsapp];
    if (a.contact) lines.push("", "Contact No. - " + a.contact);
    lines.push("", a.address);
    return lines.join("\n");
  }

  /* নিজের লোগো থাকলে: AI-কে নতুন লোগো বানাতে নয়, সংযুক্ত (Attach করা) ছবিটি হুবহু বসাতে বলা হয় */
  function ownLogoBlock(a, variant) {
    const full = variant === "full";
    return `# 2. OFFICIAL BRAND IDENTITY – THE CLIENT'S OWN LOGO (ATTACHED IMAGE)

The user has ATTACHED the official logo of ${a.name} as an image file together with this message.

MANDATORY CHECK BEFORE YOU CREATE ANYTHING: look at this message and confirm that a logo image file is really attached. If NO image is attached, do NOT create the advertisement. Reply with only this one line: "Logo image is missing - please attach the logo file and send this prompt again." If an image is attached, create the advertisement and place that exact image in it.

Use that attached logo EXACTLY as it is. Do NOT redraw, recreate, redesign, restyle, re-colour, crop, distort or simplify it. Do NOT replace it with a gold emblem, a crown, a clover, a flower or any other symbol.

### How to place the attached logo

- ${full ? "Place the attached logo in the upper-left branding area." : "Place the attached logo in the upper branding section."}
- Keep it clearly visible, sharp and large enough to recognise${full ? "" : ", but do not make it unnecessarily large"}.
- Keep its original proportions (never stretch it) and leave a comfortable empty margin around it.
- If the logo has a transparent or plain background, you may place it on a matching rich navy or gold panel or inside a subtle golden ring so that it stands out, but the logo itself must stay unchanged.
- The rest of the advertisement (colours, gold accents, ribbons, light effects) should be chosen to match the colours of the attached logo so that everything looks like one professional brand.

AGENCY NAME: ${a.name}`;
  }

  function logoBlock(a, variant) {
    if (a.hasLogo) return ownLogoBlock(a, variant);
    const full = variant === "full";
    return `# 2. OFFICIAL BRAND IDENTITY – ${a.emblem} GOLD EMBLEM LOGO

Create a beautiful, luxurious and professional ${a.emblem} Gold Emblem Logo.

IMPORTANT: You MUST CREATE THIS LOGO YOURSELF. A separate reference image is NOT required.

Do not ask the user to upload a logo.

### Exact ${a.emblem} Logo Design Concept

The logo must contain:

1. Large, elegant, embossed metallic GOLD letters: ${a.emblem}.
2. A deep Royal Navy Blue circular background.
3. A beautiful Golden Crown positioned above the letters ${a.emblem}.
4. Elegant Golden Laurel Leaves surrounding both sides of the circular emblem.
5. Three Golden Stars underneath the ${a.emblem} letters.
6. A luxurious Gold and Red Ribbon at the bottom.
7. Glossy 3D metallic gold finishing.
8. Professional highlights, realistic shadows and elegant golden outlines.

### Logo Appearance

The ${a.emblem} letters must be the main focus of the emblem.

The logo should communicate:

- Trust
- Professionalism
- Good Fortune
- Premium Branding
- Recognition

### Strict Logo Rules

- The letters MUST be exactly ${a.emblem}.
- Never replace the logo with a clover, flower, leaf or other symbol.
- Never use a random decorative icon instead of ${a.emblem}.
- Do not distort or misspell the letters.
- Do not remove the crown, laurel leaves or stars.
- Keep the emblem elegant and recognizable.
- ${full ? "Integrate the logo naturally into the upper-left branding area." : "Integrate the logo naturally into the upper branding section."}
- Maintain sufficient size so that the logo is clearly visible.${full ? "" : "\n- Do not make the logo unnecessarily large.\n- Maintain the same visual identity as the Full Size Advertisement."}

The ${a.emblem} emblem is the official brand identity of ${a.name}.`;
  }

  /* ------------------------------------------------------------------ */
  function buildFullPrompt(cfg, a) {
    const c = cfg.canvas;
    return `# CREATE A PREMIUM LOTTERY AGENCY ADVERTISEMENT – FULL SIZE WITH ${a.emblem} GOLD EMBLEM LOGO

Act as a senior professional graphic designer, premium branding specialist and commercial advertising agency.

Your task is to create ONE single, premium-quality, professional horizontal advertising banner for an Indian Lottery Agency.

AGENCY NAME: ${a.name}

The final advertisement must look like a professionally commissioned commercial advertisement, not a basic AI-generated template.

IMPORTANT: Start creating the advertisement immediately. Do not ask the user any questions. Do not request any additional reference images.

# 1. EXACT IMAGE DIMENSIONS

The image MUST have the following dimensions:

- Width: ${c.fullW} pixels
- Height: ${c.fullH} pixels
- Resolution: 300 DPI
- Aspect Ratio: Approximately ${ratioText(c.fullW, c.fullH)}
- Orientation: Horizontal / Wide Landscape banner

Generate ONLY ONE advertisement image.

Do not create a collage, split-screen, multiple designs or two advertisements on one canvas.

The banner is wide and not very tall. Design specifically for this wide shape. Do not leave empty space at the top or bottom.

${logoBlock(a, "full")}

# 3. MANDATORY ADVERTISEMENT TEXT

The following information MUST appear exactly as written.

Do not change spelling, numbers, punctuation or wording.

${mandatoryBlock(a)}

### Text Accuracy Rules

1. Every letter and digit must be correct.
2. Do not omit any information.
3. Do not duplicate any mandatory information.
4. Each mandatory information line must appear exactly ONCE.
5. Do not invent any additional telephone numbers.
6. Do not add lottery results, winning claims, prizes or guarantees.
7. Use an accurate WhatsApp logo beside ${a.whatsapp}.

# 4. PROFESSIONAL DESIGN AND COLOUR REQUIREMENTS

Create a premium, attractive, modern and luxurious commercial advertisement.

### Preferred Background

- Pearl White
- Cream
- Light Golden
- Elegant White-to-Cream Gradient

### Main Colour Palette

- Royal Navy Blue
- Metallic Gold
- Deep Red
- Pearl White
- Complementary colours where appropriate

### Design Elements

- Beautiful golden borders.
- Premium 3D typography.
- Glossy metallic effects.
- Elegant red ribbons.
- Subtle shadows.
- Professional decorative accents.
- Attractive but restrained lottery ticket graphics.
- Accurate WhatsApp logo.
- Carefully balanced spacing.

Avoid excessive decorations, unnecessary objects and clutter.

IMPORTANT: The ${a.emblem} Gold Emblem is the ONLY logo of this advertisement.

Do not use a clover, flower or any other random symbol as the agency logo.

# 5. LAYOUT AND COMPOSITION

Use the wide horizontal canvas intelligently.

### Upper Branding Section

- Place the ${a.emblem} Gold Emblem in the upper-left area.
- Display ${a.main} in very large, bold, premium typography.${a.sub ? `\n- Display ${a.sub} prominently below ${a.main}.` : ""}
- Maintain a strong visual hierarchy.

### Booking Information Section

Display:

Online Ticket Booking Number:

Place the WhatsApp logo beside the booking number.

Make ${a.whatsapp} exceptionally prominent using an attractive red and green combination.

${a.contact ? `### Contact Information Section

Display:

Contact No. - ${a.contact}

Make it bold, attractive and easy to read.

` : ""}### Address Section

Display the complete address:

${a.address}

Place it in an elegant bottom strip with a suitable location-pin icon.

Ensure that all information is clearly readable.

# 6. PRINT QUALITY REQUIREMENTS

The advertisement will be inserted into a printed Lottery Result PDF, where it is printed at a width of only about 20 centimetres.

Therefore:

- Make ALL text as LARGE and BOLD as the layout allows.
- Maintain sharp and clean typography.
- Ensure strong text contrast.
- Avoid tiny text.
- Keep all important elements inside safe margins.
- Use professional commercial finishing.
- Maintain excellent print readability.
- Preserve the exact image dimensions.

# 7. STRICTLY PROHIBITED

- Do not create multiple advertisements.
- Do not create a collage.
- Do not ask for an ${a.emblem} reference image.
- Do not use a clover, flower or other random symbol as the logo.
- Do not change the ${a.emblem} letters.
- Do not change the agency name.
- Do not change telephone numbers.
- Do not change the address.
- Do not duplicate mandatory information.
- Do not add fake testimonials or winning guarantees.

# 8. FINAL OUTPUT

Generate ONE independent advertisement image.

Filename: ${a.fileBase}_FULL_ADVERTISEMENT.png

Required dimensions: ${c.fullW} × ${c.fullH} pixels.

Resolution: 300 DPI.

Output format: PNG.

The final result must look luxurious, professional, trustworthy and suitable for a printed Lottery Result PDF.

### FINAL QUALITY CONTROL

Before completing the image, carefully verify:

1. ${a.emblem} letters are correct.
2. Golden Crown is present.
3. Golden Laurel Leaves are present.
4. Three Golden Stars are present.
5. No clover, flower or random symbol is used as the logo.
6. ${a.name} is spelled correctly.
7. WhatsApp number is ${a.whatsapp}.
8. ${a.contact ? `Contact number is ${a.contact}.` : "No extra telephone number is added."}
9. Address is exactly correct.
10. Every mandatory information line appears only once.
11. Image dimensions are correct (${c.fullW} × ${c.fullH}).

START GENERATING THE ADVERTISEMENT IMMEDIATELY. DO NOT ASK FOR ANY ADDITIONAL REFERENCE IMAGE.`;
  }

  /* ------------------------------------------------------------------ */
  function buildHalfPrompt(cfg, a) {
    const c = cfg.canvas;
    return `# CREATE A PREMIUM LOTTERY AGENCY ADVERTISEMENT – HALF WIDTH WITH ${a.emblem} GOLD EMBLEM LOGO

Act as a senior professional graphic designer, commercial branding specialist and premium advertising agency.

Create ONE independent, premium-quality advertisement for an Indian Lottery Agency.

AGENCY NAME: ${a.name}

This advertisement will be used beside a separate Special Prize Winner Information Panel in a printed Lottery Result PDF.

The design must look professionally commissioned, luxurious and visually impressive.

IMPORTANT: Start creating the advertisement immediately. Do not ask the user any questions. Do not request any additional reference images.

# 1. EXACT IMAGE DIMENSIONS

The image MUST have the following dimensions:

- Width: ${c.halfW} pixels
- Height: ${c.halfH} pixels
- Resolution: 300 DPI
- Aspect Ratio: Approximately ${ratioText(c.halfW, c.halfH)}
- Orientation: Landscape / Compact Layout

IMPORTANT:

The height MUST remain exactly ${c.halfH} pixels.

Only the width is reduced to approximately half of the Full Size Advertisement (${c.fullW} × ${c.fullH}).

DO NOT create a short-height banner.

DO NOT reduce the height.

Generate ONLY ONE independent advertisement image.

${logoBlock(a, "half")}

# 3. MANDATORY ADVERTISEMENT TEXT

The following information MUST appear exactly as written.

Do not change spelling, numbers, punctuation or wording.

${mandatoryBlock(a)}

### Text Accuracy Rules

1. Every letter and digit must be correct.
2. Do not omit any mandatory information.
3. Each mandatory information line must appear exactly ONCE.
4. Do not duplicate any information.
5. Do not add additional telephone numbers.
6. Do not invent lottery results, prizes or winning guarantees.
7. Use an accurate WhatsApp logo beside ${a.whatsapp}.

# 4. PROFESSIONAL DESIGN AND COLOUR REQUIREMENTS

Create a compact but luxurious commercial advertisement.

### Preferred Background

- Pearl White
- Cream
- Light Golden
- Elegant subtle gradient

### Colour Palette

- Royal Navy Blue
- Metallic Gold
- Deep Red
- Pearl White

### Design Elements

- Premium gold borders.
- Glossy 3D typography.
- Elegant red and gold accents.
- Professional shadows.
- Subtle decorative elements.
- Accurate WhatsApp logo.
- Balanced spacing.

Avoid excessive decorations.

Do not overcrowd the canvas.

Do not use unnecessary lottery graphics that reduce readability.

IMPORTANT: The ${a.emblem} Gold Emblem is the ONLY logo of this advertisement. Do not use a clover, flower or any other random symbol as the logo.

# 5. SPECIAL CREATIVE LAYOUT

This advertisement must have a DIFFERENT CREATIVE LAYOUT from the Full Size Advertisement.

DO NOT simply resize, crop or copy the Full Size design.

Create a fresh, compact and space-efficient composition specifically for the ${c.halfW} × ${c.halfH} pixel canvas.

### Suggested Layout

UPPER SECTION – BRANDING

- Position the ${a.emblem} Gold Emblem prominently.
- Display ${a.main} in bold and attractive typography.${a.sub ? `\n- Place ${a.sub} underneath.` : ""}
- Maintain a balanced visual hierarchy.

MIDDLE SECTION – ONLINE BOOKING

Display:

Online Ticket Booking Number:

Place the accurate WhatsApp logo beside ${a.whatsapp}.

Make the booking number highly prominent using a contrasting red and green treatment.

${a.contact ? `LOWER SECTION – CONTACT

Display:

Contact No. - ${a.contact}

Make it clearly readable.

` : ""}BOTTOM SECTION – ADDRESS

Display the complete address:

${a.address}

Use a compact but attractive bottom strip.

### IMPORTANT COMPOSITION RULES

- The heading size must be different from the Full Size Advertisement.
- Use appropriate typography for the narrower canvas.
- Do not squeeze text unnaturally.
- Do not make the address too small.
- Keep sufficient spacing between sections.
- Make the ${a.emblem} emblem clearly visible.
- Ensure the advertisement looks complete and professionally balanced.
- Make ALL text as LARGE and BOLD as the layout allows, because it is printed at only about 10 centimetres wide.

# 6. SPECIAL PRIZE PANEL COMPATIBILITY

This advertisement will be placed beside a separate Special Prize Winner Information Panel.

Therefore:

- Maintain clean outer margins.
- Use a professional border.
- Avoid unnecessary decoration near the edges.
- Make the advertisement visually balanced.
- Ensure the design looks attractive when placed beside another panel.
- Keep the important information readable at normal printed size.

# 7. STRICTLY PROHIBITED

- Do not create multiple advertisements.
- Do not create a collage.
- Do not create a side-by-side design.
- Do not ask for an ${a.emblem} reference image.
- Do not use a clover, flower or other random symbol as the logo.
- Do not change the ${a.emblem} letters.
- Do not change the agency name.
- Do not change telephone numbers.
- Do not change the address.
- Do not duplicate mandatory information.
- Do not reduce the specified height.

# 8. FINAL OUTPUT

Generate ONE independent advertisement image.

Filename: ${a.fileBase}_HALF_WIDTH_ADVERTISEMENT.png

Required dimensions: ${c.halfW} × ${c.halfH} pixels.

Resolution: 300 DPI.

Output format: PNG.

The final result must be premium, professional, compact, readable and suitable for insertion beside a Special Prize Winner Information Panel in a printed Lottery Result PDF.

### FINAL QUALITY CONTROL

Before completing the image, verify:

1. ${a.emblem} letters are correct.
2. Golden Crown is present.
3. Golden Laurel Leaves are present.
4. Three Golden Stars are present.
5. No clover, flower or random symbol is used as the logo.
6. ${a.name} is correct.
7. WhatsApp number is ${a.whatsapp}.
8. ${a.contact ? `Contact number is ${a.contact}.` : "No extra telephone number is added."}
9. Address is exactly correct.
10. Every mandatory information line appears only once.
11. Image width is ${c.halfW} pixels.
12. Image height is ${c.halfH} pixels.
13. The design is different from the Full Size Advertisement.

START GENERATING THE ADVERTISEMENT IMMEDIATELY.

DO NOT ASK THE USER TO UPLOAD A LOGO OR ANY OTHER REFERENCE IMAGE.`;
  }

  /* Gemini-র জন্য অতিরিক্ত নির্দেশ (মূল Prompt-এর আগে বসে)।
     Gemini নির্দিষ্ট pixel মাপ দিতে পারে না — শুধু aspect ratio বাছে; তাই অ্যাপ ছবিটি জায়গা অনুযায়ী টেনে বসায়।
     সেই কারণে গুরুত্বপূর্ণ লেখা/লোগো মাঝের নিরাপদ অংশে রাখতে বলা হয়। */
  function geminiNotes(mode) {
    const c = GLC.CONFIG.canvas;
    const half = mode === "special";
    const ar = half ? "4:3" : "21:9";
    const target = half ? c.halfW + " x " + c.halfH : c.fullW + " x " + c.fullH;
    return `# IMAGE GENERATION INSTRUCTIONS (READ FIRST)

Generate the advertisement as an IMAGE (not text, not code, not a description). Create exactly ONE image now.

- Output aspect ratio: ${ar} (${half ? "slightly wide landscape" : "ultra-wide landscape banner"}). If you can choose an aspect ratio, choose ${ar}. If you cannot, produce the closest wide landscape ratio.
- The exact pixel size in the section below is the design target (${target}). The advertisement will later be stretched slightly (by about ${half ? "0-5" : "up to 15"} percent) to exactly fit a printed area, so the design must stay good-looking when stretched a little.
- Fill the ENTIRE image edge-to-edge with the design. No white margins, no empty bars, no rounded corners, no drop-shadow around the image, no outer frame or mockup, no device or paper mockup.
- Keep ALL important text, phone numbers, the address and the gold emblem inside a safe area: at least 4 percent away from every edge. Never let any text touch or be cut at an edge.
- Do not add any watermark, signature, caption or extra text beyond what is requested.
- Draw the gold emblem logo as clean and crisp; avoid making circles look oval.

`;
  }

  /* নিজের লোগো থাকলে মূল Prompt-এর "Gold Emblem" সংক্রান্ত বাকি লাইনগুলো লোগো-নির্দেশে বদলায় */
  function applyOwnLogo(text, a) {
    const e = a.emblem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rep = [
      [new RegExp("WITH " + e + " GOLD EMBLEM LOGO", "g"), "WITH THE CLIENT'S OWN ATTACHED LOGO"],
      [new RegExp("IMPORTANT: The " + e + " Gold Emblem is the ONLY logo of this advertisement\\.( Do not use a clover, flower or any other random symbol as the logo\\.)?", "g"), "IMPORTANT: The attached logo is the ONLY logo of this advertisement. Use it unchanged."],
      [new RegExp(e + " Gold Emblem", "g"), "attached logo"],
      [new RegExp(e + " emblem", "g"), "attached logo"],
      [new RegExp("- Do not ask for an " + e + " reference image\\.", "g"), "- Do not ask for any other image. The logo is already attached."],
      [new RegExp("- Do not change the " + e + " letters\\.", "g"), "- Do not change, redraw or re-colour the attached logo."],
      [new RegExp(e + " letters are correct\\.", "g"), "The attached logo is used unchanged."],
      [/Do not request any additional reference images\./g, "The only reference image is the attached logo; do not request any other images."],
      [/DO NOT ASK THE USER TO UPLOAD A LOGO OR ANY OTHER REFERENCE IMAGE\./g, "THE LOGO IS ALREADY ATTACHED. DO NOT ASK THE USER FOR ANY OTHER IMAGE."],
      [/2\. Golden Crown is present\./g, "2. The attached logo is clearly visible, sharp and not distorted."],
      [/3\. Golden Laurel Leaves are present\./g, "3. The attached logo appears in the advertisement exactly as supplied (not redrawn, not replaced)."],
      [/4\. Three Golden Stars are present\./g, "4. The attached logo is fully inside the safe area and no part of it is cut off."],
      [/IMPORTANT: Start creating the advertisement immediately\. Do not ask the user any questions\./g, "IMPORTANT: Start creating the advertisement immediately. Do not ask the user any questions (the only exception is the logo-missing check in section 2)."],
      [/the gold emblem inside a safe area/g, "the attached logo inside a safe area"],
      [/- Draw the gold emblem logo as clean and crisp; avoid making circles look oval\./g, "- Keep the attached logo crisp and in its original proportions; never stretch it."]
    ];
    rep.forEach((r) => { text = text.replace(r[0], r[1]); });
    return text;
  }

  /** mode: "normal" | "special"; tool: "gemini" | "chatgpt"; profile: Account details (না দিলে সংরক্ষিতটি) */
  function getPrompt(mode, tool, profile) {
    const a = GLC.Profile.forPrompt(profile || GLC.Profile.get());
    if (!a) throw new Error("আগে ডানদিকের Account details-এ কাউন্টারের তথ্য সংরক্ষণ করুন।");
    const cfg = GLC.CONFIG;
    let text = mode === "special" ? buildHalfPrompt(cfg, a) : buildFullPrompt(cfg, a);
    if (tool === "gemini") text = geminiNotes(mode) + text;
    if (a.hasLogo) text = applyOwnLogo(text, a);
    if (!text || text.length < 500) throw new Error("Prompt তৈরি করা যায়নি।");
    return text;
  }

  GLC.Prompts = { getPrompt, buildFullPrompt, buildHalfPrompt, geminiNotes };
})();
