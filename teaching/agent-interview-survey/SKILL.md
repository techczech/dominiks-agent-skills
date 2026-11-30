---
name: agent-interview-survey
description: Interview a person from a survey file, show their answers for approval, then save an offline HTML copy and follow the survey's sending method.
---

# Agent interview survey

## Survey file

Use the survey named in the request. Otherwise look in `surveys/` next to this skill. Use the sole survey if there is one, ask which if there are several, and stop if there are none. Skip `surveys/README.md`, which describes the format.

## Course materials

Before the interview, read everything listed under the survey's `materials` (slides, objectives, activities, transcripts; file paths are relative to the survey file, or web addresses). Use them to know what was covered, so you can:

- recognise what the person refers to and name the session, activity or idea back to them;
- ask follow-ups about specific parts of the course, especially objectives their answers have not touched;
- notice when an answer shows a misunderstanding and ask what was unclear about it.

Do not teach, correct or quiz them during the interview, and do not put anything from the materials into their answers.

## Interview

- Open with the survey's `intro` in one or two sentences.
- Follow the survey's body notes and aim for its `minutes`.
- Ask the survey's questions in order, one at a time, and wait for each answer.
- You may rephrase a question to fit what they said before.
- When an answer is vague, ask one or two short follow-ups (`follow_ups` gives hints), then move on.
- They can skip any question.
- Write the answers in the person's own words. Tidy spelling and join short answers into sentences; add nothing they did not say.

## Approve

Show the exact answers under each question's `label`, in order. Mark skipped questions as “Skipped” and leave those fields blank when sending. Explain how the answers will be saved and sent, including if the form link is missing. Ask for a clear yes or changes. After any edits, show the full text again. If they decline, stop before saving or sending.

## Save the approved copy

After approval, use `assets/answers-template.html` to write one UTF-8 file named `answers-<survey-id>-<YYYY-MM-DD>.html` in the person's current folder. Use today's local date. Set the document title to “Approved survey answers”, use the survey's `title`, and include the line “The participant approved this text.” Repeat the question block in survey order with the exact approved labels and answers, including the agreed skipped markers. HTML-escape all inserted text and preserve answer line breaks.

Keep the inline CSS and use no scripts or external resources. Ask before replacing a file with the same name. Tell the person where the file is and that they can attach it to an email. Save it before following `sending` so the copy is available for paste and if sending fails.

## Send

Use the survey's `sending` method:

- `direct`: write the approved answers to `answers.json` (question id → text) and run `python3 scripts/send_ms_form.py <survey file> answers.json` from this skill's folder. If it fails, use `paste`.
- `paste`: show each approved answer in its own copyable block under its label. If `form_url` is a real link, open it or give the person the link. Ask them to paste the answers, submit and tell you when they see the thank-you page. If the link is missing or a placeholder, tell them they can use the copyable answers once they have the link.

Say it was sent only when the script reports `SENT` or the person confirms the thank-you page.
