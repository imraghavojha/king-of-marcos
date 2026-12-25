# The dark act as one patch on a given commit: every file as it is there, with only these changes.
import subprocess,os,sys,re
R=os.getcwd()+'/'; T=sys.argv[1]; W='/tmp/kom-roads/clean/'; out=''
M='content/missions/06-home-court/'
def show(f): return subprocess.run(['git','show',f'{T}:{f}'],capture_output=True,text=True,check=True).stdout
def here(f): return open(R+f).read()
def army(o,n):
    A='/** From where, and who. The doors take turns'; A2='/** The two ends of the west stand,'; B='/** Seconds left on the clock. */'
    return o[:o.index(A)]+n[n.index(A2):n.index(B)]+o[o.index(B):]
def lines(marks,after):
    def f(o,n):
        add=''.join(l+'\n' for l in n.split('\n') if any(l.lstrip().startswith(m) for m in marks)); k=o.index(after); k=o.index('\n',k)+1
        return o[:k]+add+o[k:]
    return f
jobs={M+'army.ts':army, M+'places.ts':lines(['/** The two ends of the west stand, where','endSouth: at('],'  seats: at('), M+'NOTES.md':lambda o,n:n,
 'src/client/audio/signals.ts':lines(["'end/south': told("],"    'door/#': told({ 0: 'lobby'"), 'content/missions/SIGNALS.md':lines(['| end/south |','| end/north |'],'| door/0, door/1, door/2 |')}
for f,make in jobs.items():
    o=show(f); b=make(o,here(f)); assert b!=o,f
    for d,t in (('a/',o),('b/',b)): os.makedirs(os.path.dirname(W+d+f),exist_ok=True); open(W+d+f,'w').write(t)
    out+=''.join((l.split('\t')[0] if l[:3] in('---','+++') else l)+'\n' for l in subprocess.run(['diff','-u','a/'+f,'b/'+f],capture_output=True,text=True,cwd=W).stdout.split('\n')[:-1])
open(R+'tools/zz-level/dark.patch','w').write(out)
