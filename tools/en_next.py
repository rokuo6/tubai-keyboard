"""下一个词的联想 nx.txt：前一个词\t后面常跟的词。Google Books 两词、三词频率（orgtre 整理，CC BY 3.0）加上自己写的聊天常用搭配
用法：python3 -I en_next.py 2grams.csv 3grams.csv ../web/data"""
import csv,sys,collections
A,B,W=sys.argv[1:4];n=collections.defaultdict(collections.Counter)
for f in(A,B):
    for r in csv.DictReader(open(f,encoding='utf-8')):
        w=r['ngram'].lower().split(' ')
        if not all(x.replace("'",'').isalpha() for x in w): continue
        k=' '.join(w[:-1]);n[k][w[-1]]+=int(r['freq'])
CHAT='''i: am have want think love don't can will was just like know need would
i am: so not going a very fine sorry in at
i'm: so sorry not going fine in at really
i love: you it this your
i want: to a you it
i don't: know want think have like
i think: so it i that you we
i like: it you this your to
i have: to a been no
i miss: you
i hope: you so to it
i can: do help see not
i can't: wait believe do find
i will: be do go
i'll: be do go see let try
i need: to a your some
i would: like love
i just: want wanted got finished
thank: you god
thank you: so for very and
thank you so: much
thank you for: your the coming
thank you very: much
thanks: for a so to
so: much i good sorry happy cute many
how: are do about much is many can long
how are: you things we
how are you: doing today
how about: you we tomorrow
how much: is does
how do: you i
how do you: do feel say
good: morning night luck job idea to evening for
good morning: everyone
nice: to day job work
nice to: meet see
nice to meet: you
see: you the it a
see you: tomorrow later soon then there
what: is are do about time does a happened
what are: you the
what are you: doing going talking
what do: you
what do you: think mean want do
what time: is do
what's: your up the wrong going
where: are is do can did
where are: you we
when: are is do will i
who: is are was
why: are do not is did
are: you we there they
are you: ok going there sure free coming
can: you i we be not
can you: help tell please send
can i: have get ask help
could: you be not have
could you: please help tell
do: you not it we i
do you: want have know like think
don't: worry know want forget be have think
don't worry: about
you: are can have want know look too
you are: so welcome right a not
you're: welcome right so not
let: me us
let me: know see check help
let me know: if when
let's: go do meet have eat
looking: forward for at
looking forward: to
happy: birthday new to for
happy new: year
happy birthday: to
merry: christmas
have: a you to been fun
have a: good nice great
have a nice: day weekend trip
of: course the
no: problem one way worries
excuse: me
sorry: for to about i
sorry for: the being
sorry to: hear
sorry i: am can't
please: let help send tell wait
wait: for a
wait for: me you
wait a: minute
a: lot little few good bit
a lot: of
a little: bit
come: on back to here
going: to on out
talk: to later about
take: care a it
take care: of
right: now
never: mind
as: soon well
as soon: as
as soon as: possible
be: careful there able
it: is was will looks
it's: ok so a not okay my
that's: great right so ok a
this: is
this is: a my so the
we: are can have should
we are: going
my: name friend mom family phone
my name: is
in: the my a japan
at: the home work school
to: be the see meet you'''
o={}
for l in CHAT.split('\n'):
    k,v=l.split(': ');o[k]=v.split()
for k,c in n.items():
    if ' ' in k and sum(c.values())<4e6: continue
    l=o.setdefault(k,[])
    for w,_ in c.most_common(6):
        if w not in l and len(l)<8: l.append(w)
t='\n'.join(k+'\t'+' '.join(v) for k,v in o.items());open(W+'/nx.txt','w',encoding='utf-8').write(t);print(len(o),len(t))
