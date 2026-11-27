const $=s=>document.querySelector(s),m=$('#m');
const E=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const root=document.documentElement,LT=()=>root.dataset.t!='dark';
const ic=(p,z=20)=>`<svg viewBox="0 0 24 24" width=${z} height=${z} fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round>${p}</svg>`;
const BOOK='<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
PEN='<path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/>',
ARCH='<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
CHART='<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
CAL='<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
TGT='<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
MOON='<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
SUN='<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';

const dv=t=>`<div class=dv><span>${t}</span></div>`;

const md=s=>E(s).replace(/!\[[^\]]*\]\((https?:[^)\s]+)\)/g,'<img src="$1" alt="figura da questão">').replace(/\n/g,'<br>');

let UID='';
const GL=['tema','users','sess'],
KK=k=>GL.includes(k)?k:'u:'+UID+':'+k;

const GM={},GU='__guest__';

const ld=(k,d)=>{
    try{
        if(UID==GU&&!GL.includes(k))
            return k in GM?JSON.parse(GM[k]):d;
        return JSON.parse(localStorage.getItem(KK(k)))??d;
    }catch{
        return d;
    }
},
sv=(k,v)=>{
    try{
        if(UID==GU&&!GL.includes(k)){
            GM[k]=JSON.stringify(v);
            return;
        }
        localStorage.setItem(KK(k),JSON.stringify(v));
    }catch{}
};

const API='https://api.enem.dev/v1',
AREAS={
    'linguagens':'Linguagens',
    'ciencias-humanas':'Ciências Humanas',
    'ciencias-natureza':'Ciências da Natureza',
    'matematica':'Matemática'
};

const MIN={
    'linguagens':300,
    'ciencias-humanas':300,
    'ciencias-natureza':300,
    'matematica':320
},
MAX={
    'linguagens':800,
    'ciencias-humanas':830,
    'ciencias-natureza':870,
    'matematica':970
};

const REF={
    'linguagens':520,
    'ciencias-humanas':530,
    'ciencias-natureza':500,
    'matematica':525,
    red:650
};

const cache={};
let tick;

async function load(y,l){
    const k=y+l;
    if(cache[k])return cache[k];

    const im=ld('imp'+y,null);
    if(im){
        const q=fromRows(im,y);
        if(q.length)return cache[k]=q;
    }

    if(SRC[y]=='hf'){
        const r=await fetch(HFU(y)).catch(()=>null);

        if(!r||!r.ok)
            throw new Error('Não foi possível baixar a prova de '+y+' da base aberta (Hugging Face). Baixe o arquivo '+y+'.jsonl da base maritaca-ai/enem e use "Adicionar prova de um arquivo" na página de provas.');

        const q=fromRows(
            (await r.text()).split('\n').filter(Boolean).map(t=>{
                try{return JSON.parse(t)}
                catch{return null}
            }),y
        );

        if(!q.length)
            throw new Error('O arquivo de '+y+' não trouxe questões no formato esperado.');

        return cache[k]=q;
    }

    const get=async u=>{
        const c=new AbortController(),
        t=setTimeout(()=>c.abort(),15000);

        try{
            const r=await fetch(API+u,{signal:c.signal});

            if(!r.ok)
                throw new Error('A API respondeu com erro '+r.status+'.');

            return await r.json();
        }catch(e){
            throw new Error(
                e.name=='AbortError'
                ?'A API demorou demais para responder.'
                :/^A API/.test(e.message)
                ?e.message
                :'Sem conexão com api.enem.dev. Abra o arquivo direto no navegador (não na prévia do chat) e confira a internet.'
            );
        }finally{
            clearTimeout(t);
        }
    };

    let lg='';

    try{
        const ex=await get('/exams/'+y),
        L=(ex.languages||[]).map(x=>x.value||x);

        if(L.length)
            lg='&language='+(L.includes(l)?l:L[0]);

    }catch(e){
        if(/Sem conexão|demorou/.test(e.message))throw e;
    }

    let all=[],o=0;

    for(;;){
        const j=await get(`/exams/${y}/questions?limit=50&offset=${o}${lg}`);

        all.push(...(j.questions||[]));

        if(!j.metadata||!j.metadata.hasMore)break;

        o+=50;
    }

    if(!all.length)
        throw new Error('A API não devolveu questões desta prova.');

    return cache[k]=all.sort((a,b)=>a.index-b.index);
}

let YEARS=Array.from({length:15},(_,i)=>2023-i),YP;

const SRC={},
HFU=y=>`https://huggingface.co/datasets/maritaca-ai/enem/resolve/main/${y}.jsonl`;

YEARS.forEach(y=>SRC[y]='api');

const years=()=>YP=YP||(async()=>{
    try{
        const r=await fetch(API+'/exams'),
        j=await r.json();

        (Array.isArray(j)?j:j.exams||[])
            .map(x=>+x.year)
            .filter(Boolean)
            .forEach(y=>SRC[y]='api');
    }catch{}

    for(const y of[2026,2025,2024]){
        if(SRC[y])continue;

        try{
            const r=await fetch(HFU(y),{method:'HEAD'});
            if(r.ok)SRC[y]='hf';
        }catch{}
    }

    for(let y=2009;y<=2035;y++)
        if(ld('imp'+y,null))SRC[y]='imp';

    YEARS=Object.keys(SRC).map(Number).sort((a,b)=>b-a);
})();

const AR45=n=>n<=45
    ?'linguagens'
    :n<=90
    ?'ciencias-humanas'
    :n<=135
    ?'ciencias-natureza'
    :'matematica';

function fromRows(rows,y){
    const seen=new Set(),out=[];

    rows.forEach((r,i)=>{
        if(!r||!Array.isArray(r.alternatives)||r.alternatives.length<2)return;

        const idx=+(r.index||r.questionNumber||(String(r.id||'').match(/(\d+)\D*$/)||[])[1]||i+1),
        lab=String(r.label||r.correctAlternative||'').trim().toUpperCase().slice(0,1);

        if(!/[A-E]/.test(lab)||seen.has(idx))return;

        seen.add(idx);

        const fig=(Array.isArray(r.figures)?r.figures:[])
            .filter(f=>/^https?:/.test(f))
            .map(f=>`\n\n![figura](${f})`).join(''),

        ds=!fig&&Array.isArray(r.description)&&r.description.length
            ?`\n\n[Descrição da figura: ${r.description.join(' ')}]`
            :'';

        out.push({
            title:'Questão '+idx,
            index:idx,
            discipline:r.discipline||AR45(idx),
            language:null,
            year:y,
            context:String(r.question||r.context||'')+fig+ds,
            alternativesIntroduction:'',
            correctAlternative:lab,
            alternatives:r.alternatives.map((t,k)=>{
                const o=typeof t=='object'&&t?t:{text:t};

                return{
                    letter:'ABCDE'[k],
                    text:String(o.text??o.texto??'').replace(/^\s*\(?[A-E][\).]\s*/,''),
                    file:o.file||null
                };
            })
        });
    });

    return out.sort((a,b)=>a.index-b.index);
}

const fillY=async()=>{
    await years();

    const y=$('#y');

    if(y)y.innerHTML=YEARS.map(v=>`<option>${v}</option>`).join('');
};

const sel=()=>(
    setTimeout(fillY),
    `<div class=row>
        <select id=y>${YEARS.map(v=>`<option>${v}</option>`).join('')}</select>
        <select id=l>
            <option value=ingles>Inglês</option>
            <option value=espanhol>Espanhol</option>
        </select>
    </div>`
);

const HOME='<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
CHEV='<path d="m9 18 6-6-6-6"/>',
BACK='<path d="m15 18-6-6 6-6"/>',
CAM='<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
TYPE='<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>';

const pg=(e,t,sb)=>{
    const h=$('#hero');

    h.className='sub';

    h.innerHTML=`<div class=hin>
        <a class=bc data-go=home>${ic(HOME,16)} Início</a>
        <div class=eb>${e}</div>
        <h1>${t}</h1>
        <p>${sb}</p>
    </div>`;
};

const lvl=t=>t>=900
    ?'Excelente'
    :t>=750
    ?'Muito bom'
    :t>=600
    ?'Bom'
    :t>=400
    ?'Intermediário'
    :'Em construção';
