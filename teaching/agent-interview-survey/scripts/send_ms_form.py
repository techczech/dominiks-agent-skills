#!/usr/bin/env python3
"""Send approved answers to an anonymous Microsoft Form, or discover a form's ids.

  send_ms_form.py --discover <form response URL>   print ms_form ids and question ids
  send_ms_form.py <survey.md> <answers.json>        post answers (question id -> text)

Standard library only. Sends nothing but the answers given. Works only for forms
set to "Anyone can respond"; anything else fails and the agent falls back to paste.
"""
import datetime, json, re, sys, urllib.error, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}
ALLOWED_HOSTS = {"forms.office.com", "forms.microsoft.com", "forms.cloud.microsoft"}
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
FORM_ID = re.compile(r"[A-Za-z0-9_-]+")


def check_host(url):
    """Refuse any address outside Microsoft Forms."""
    host = urllib.parse.urlparse(url).netloc.lower()
    if urllib.parse.urlparse(url).scheme != "https" or host not in ALLOWED_HOSTS:
        sys.exit(f"Refused: {host or url} is not a Microsoft Forms address. Use the paste method.")
    return host


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
        return r.read().decode()


def discover(form_url):
    fid = urllib.parse.parse_qs(urllib.parse.urlparse(form_url).query)["id"][0]
    host = check_host(form_url)
    m = re.search(r'prefetchFormUrl":"(https://[^"]+)"', get(form_url))
    if not m:
        sys.exit("Could not find the form's data address; is the form open to anyone?")
    api = m.group(1).replace("\\u0027", "'")
    check_host(api)
    t, u = re.search(r"/api/([0-9a-f-]{36})/users/([0-9a-f-]{36})/", api).groups()
    data = json.loads(get(api))
    print(f"ms_form:\n  tenant: {t}\n  owner: {u}\n  form: {fid}\n  host: {host}")
    print("settings:", data.get("settings"))
    for q in data.get("questions", []):
        print(f"  {q['id']}  {q.get('type')}  required={q.get('required')}  {q.get('title')}")


def frontmatter(path):
    text = open(path, encoding="utf-8").read()
    block = text.split("---", 2)[1]
    ms = dict(re.findall(r"^\s{2}(tenant|owner|form|host):\s*(\S+)", block, re.M))
    qmap = dict(re.findall(r"-\s*id:\s*(\S+)[\s\S]*?form_question:\s*(\S+)", block))
    url = re.search(r"^form_url:\s*(\S+)", block, re.M).group(1)
    return ms, qmap, url


def send(survey, answers_path):
    ms, qmap, url = frontmatter(survey)
    host = check_host(url)
    if ms.get("host") and ms["host"].lower() != host:
        sys.exit("Refused: ms_form host does not match form_url. Use the paste method.")
    if not (UUID.fullmatch(ms.get("tenant", "")) and UUID.fullmatch(ms.get("owner", "")) and FORM_ID.fullmatch(ms.get("form", ""))):
        sys.exit("Refused: ms_form ids are malformed. Use the paste method.")
    answers = json.load(open(answers_path, encoding="utf-8"))
    rows = [{"questionId": qmap[k], "answer1": v.strip()} for k, v in answers.items() if k in qmap and v and v.strip()]
    if not rows:
        sys.exit("Nothing to send.")
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    body = json.dumps({"startDate": now, "submitDate": now, "answers": json.dumps(rows)}).encode()
    endpoint = f"https://{host}/formapi/api/{ms['tenant']}/users/{ms['owner']}/forms('{ms['form']}')/responses"
    req = urllib.request.Request(endpoint, data=body, method="POST", headers={
        **UA, "Content-Type": "application/json", "Origin": f"https://{host}", "Referer": url})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            print("SENT", r.status)
    except urllib.error.HTTPError as e:
        sys.exit(f"NOT SENT: HTTP {e.code}. Use the paste method instead.")
    except urllib.error.URLError as e:
        sys.exit(f"NOT SENT: {e.reason}. Use the paste method instead.")


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--discover":
        discover(sys.argv[2])
    elif len(sys.argv) == 3:
        send(sys.argv[1], sys.argv[2])
    else:
        sys.exit(__doc__)
