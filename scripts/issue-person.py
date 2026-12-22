"""Issue one new FIELDSTOCK person using an admin psql connection. Never commit art."""
import argparse, base64, json, pathlib, subprocess
parser=argparse.ArgumentParser()
parser.add_argument("directory",type=pathlib.Path)
parser.add_argument("--issue",action="store_true")
args=parser.parse_args()
profile=json.loads((args.directory/"profile.json").read_text())
def literal(value):
    return "'"+value.replace("'","''")+"'"
number=literal(profile["number"])
commands=["BEGIN;","SET LOCAL standard_conforming_strings=on;"]
for face in ["Base","Refractor","Gold","Black","Back"]:
    art=(args.directory/(face+".webp")).read_bytes()
    if art[:4]!=b"RIFF" or art[8:12]!=b"WEBP":
        raise ValueError(face)
    data=base64.b64encode(art).decode("ascii")
    commands.append(f"insert into glb_private.people_art values({number},'{face}',decode('{data}','base64'));")
values=[literal(profile[k]) for k in ["number","slug","name","team_slug","team_name","photo","bio"]]
values.extend(literal(json.dumps(profile[k])) for k in ["facts","statistics"])
commands.append("select glb_private.issue_person("+",".join(values)+");")
commands.append(f"""select e.variant,e.quantity,count(*) as copies,min(c.serial),max(c.serial)
from public.glb_editions e join glb_private.copies c on e.id=c.edition_id
where e.facts->>'card_number'={number} group by 1,2;""")
commands.append("COMMIT;" if args.issue else "ROLLBACK;")
subprocess.run(["psql","-X","-v","ON_ERROR_STOP=1"],input="\n".join(commands),text=True,check=True)

