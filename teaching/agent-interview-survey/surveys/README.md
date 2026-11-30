# Survey file format

One Markdown file per session. YAML frontmatter holds everything the agent needs; the body is optional notes for the interviewer (tone, things to probe).

```yaml
id: example-workshop-feedback       # short slug using lowercase letters, digits and hyphens
title: Example workshop feedback
intro: A short conversation about what you learned and what you still want to learn.
minutes: 5
materials:                          # what the course covered; the agent reads these first
  - materials/objectives.md         # paths relative to this file, or web addresses
  - https://example.org/slides.html
sending: paste                      # paste | direct
form_url: PLACEHOLDER-FORM-URL       # replace with your form's response link
ms_form:                            # only for direct sending; fill with --discover
  tenant: ...
  owner: ...
  form: ...
questions:
  - id: name
    label: Your name (optional)
    ask: Do you want to include your name, or keep it anonymous?
    form_question: r...             # Forms question id (direct sending only)
  - id: learned
    label: What did you learn?
    ask: What did you learn today?
    follow_ups: [Which activity was that in?, What would you use it for in your own work?]
    form_question: r...
```

Put local materials (slides exported as text or Markdown, objectives, transcripts) in a `materials/` folder next to the survey file, so they ship with the skill. The agent asks the questions in this order. `ms_form` and `form_question` are needed only for direct sending; `python3 scripts/send_ms_form.py --discover <form_url>` prints them.

In both sending modes the agent saves the approved answers as `answers-<id>-<YYYY-MM-DD>.html` in the participant's current folder.
