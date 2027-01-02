import{Z as a,a3 as b,a4 as x,a5 as j,a8 as u,a1 as E,a2 as y,r as o}from"./index-BxMMu595.js";import{d as w,m as S}from"./embed-DEyD2u3q.js";import{ek as v}from"./printer-EBXIT5DJ-iU5czJyg.js";import{a as N,p as D}from"./highlight-html-c4FvSgvf.js";const T=`sequence 注文を受ける
box shop as お店
box api as 注文の窓口
step 注文する
  shop -> api: 注文を送る
step 受け付ける
  api -> shop: 受付の番号を返す
`,O=`sequence Take an order
box shop as Shop
box api as Order API
step Place the order
  shop -> api: Send the order
step Accept it
  api -> shop: Return the order number
`,$=`<dg-sequence title="注文を受ける" data-header>
  <dg-box id="shop">お店</dg-box>
  <dg-box id="api">注文の窓口</dg-box>

  <dg-step title="注文する">
    <dg-body>注文を送る</dg-body>
    <dg-edge from="shop" to="api">注文を送る</dg-edge>
  </dg-step>

  <dg-step title="受け付ける">
    <dg-body>受付の番号を返す</dg-body>
    <dg-edge from="api" to="shop">受付の番号を返す</dg-edge>
  </dg-step>
</dg-sequence>
`,k=`<dg-sequence title="Take an order" data-header>
  <dg-box id="shop">Shop</dg-box>
  <dg-box id="api">Order API</dg-box>

  <dg-step title="Place the order">
    <dg-body>Send the order</dg-body>
    <dg-edge from="shop" to="api">Send the order</dg-edge>
  </dg-step>

  <dg-step title="Accept it">
    <dg-body>Return the order number</dg-body>
    <dg-edge from="api" to="shop">Return the order number</dg-edge>
  </dg-step>
</dg-sequence>
`,C={ja:{eyebrow:"組み込み",lead:"1つの図を、外部のページに置く5つの方法で表示しています。どの図も、ツールバーからコードの表示、エディタでの編集、コピー、エクスポート、拡大ができます。",back:"← 使い方の「ほかのツールに組み込む」に戻る",notation:"この図の記法",ways:{script:{name:"scriptの1行",note:'<pre class="dragon">にdata-header属性を付けると、図にツールバーが付きます。'},npm:{name:"SDKの関数",note:"SDKのmountDragon関数で、要素にツールバー付きの図を置きます。"},element:{name:"Web Component",note:"defineDragonElementで登録した<dragon-diagram>要素が、中に書いた記法を図にします。"},iframe:{name:"iframe",note:"embedUrlで作ったURLを、iframeで開きます。"},standalone:{name:"standalone",note:"通信しないstandaloneフォルダーをページの隣に置き、HTMLの要素で書いた図を描きます。"}}},en:{eyebrow:"Embedding",lead:"The diagram below, placed on a page in each of the five ways. Every one has the bar with Code, Editor, Copy, Export and expand.",back:"← Back to the embedding section of the docs",notation:"Sample notation",ways:{script:{name:"One script line",note:'Add data-header to a <pre class="dragon"> block and the script puts the bar on that block.'},npm:{name:"The SDK function",note:"The SDK function mountDragon puts the diagram with its bar in an element."},element:{name:"Web Component",note:"The <dragon-diagram> element registered by defineDragonElement reads the text inside as the notation."},iframe:{name:"iframe",note:"Open the embed page URL made by embedUrl in an iframe."},standalone:{name:"standalone",note:"Put the offline standalone folder beside the page and draw the HTML-form diagram."}}}},m="/dragon/",R="0.97.1".split(".").slice(0,2).join("."),A=["script","npm","element","iframe","standalone"],H=e=>(e==="en"?O:T).trimEnd(),I=e=>(e==="en"?k:$).trimEnd(),f=e=>(e.split(`
`)[0]??"").replace(/^\S+\s*/u,"").trim(),U=(e,n)=>e.split(`
`).map(t=>t===""?t:`${n}${t}`).join(`
`);function L(e,n,t){switch(e){case"script":return[`<script type="module" src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@${R}/dist/cdn/dragon.js"><\/script>`,"",'<pre class="dragon" data-header>',n,"</pre>"].join(`
`);case"npm":return['import { mountDragon } from "@cardenelabs/dragon/embed";',"",'const source = await (await fetch("sample.dragon")).text();','const host = document.getElementById("figure");','if (host === null) throw new Error("#figure not found");',`mountDragon(host, source, { lang: "${t}" });`].join(`
`);case"element":return['<script type="module">','  import { defineDragonElement } from "@cardenelabs/dragon/embed";',"  defineDragonElement();","<\/script>","","<dragon-diagram>",U(n,"  "),"</dragon-diagram>"].join(`
`);case"iframe":return[`<iframe id="figure" title="${f(n)}" allow="clipboard-write" style="width: 100%; height: 640px; border: 0"></iframe>`,"",'<script type="module">','  import { embedUrl } from "@cardenelabs/dragon";',"",'  const source = await (await fetch("sample.dragon")).text();','  const frame = document.getElementById("figure");',`  frame.src = await embedUrl(source, { lang: "${t}" });`,"<\/script>"].join(`
`);case"standalone":return['<script src="standalone/dragon.js"><\/script>',"",I(t)].join(`
`)}}function l({src:e,title:n}){const t=o.useRef(null);return o.useEffect(()=>{const r=t.current;if(r===null)return;let d,s;const i=()=>{const c=r.contentDocument?.body;if(!c)return;const p=()=>{const h=c.firstElementChild?.offsetHeight??0;h>0&&(r.style.height=`${h}px`)},g=()=>{d?.disconnect(),d=new ResizeObserver(p),c.firstElementChild&&d.observe(c.firstElementChild),p()};s?.disconnect(),s=new MutationObserver(g),s.observe(c,{childList:!0}),g()};return r.addEventListener("load",i),()=>{r.removeEventListener("load",i),d?.disconnect(),s?.disconnect()}},[e]),a.jsx("iframe",{ref:t,className:"embedding-frame",title:n,src:e,allow:"clipboard-write"})}function P({lang:e,title:n}){return a.jsx(l,{src:`${m}script/demo.html?lang=${e}`,title:n})}function q({source:e,lang:n}){const t=o.useRef(null);return o.useEffect(()=>{if(t.current===null)return;const r=S(t.current,e,{lang:n});return()=>r.destroy()},[e,n]),a.jsx("div",{ref:t,"data-embed":"figure"})}function B({source:e}){const n=o.useRef(null);return o.useEffect(()=>{if(n.current===null)return;w();const t=document.createElement("dragon-diagram");return t.textContent=e,n.current.replaceChildren(t),()=>t.remove()},[e]),a.jsx("div",{ref:n})}function F({source:e,lang:n,title:t}){const[r,d]=o.useState(null);return o.useEffect(()=>{let s=!0;return v(e,{base:`${location.origin}${m}`,lang:n}).then(i=>{s&&d(i)}),()=>{s=!1}},[e,n]),r===null?a.jsx("div",{className:"embedding-frame"}):a.jsx(l,{src:r,title:t})}function J({way:e,source:n,lang:t}){const r=f(n);switch(e){case"script":return a.jsx(P,{lang:t,title:r},t);case"npm":return a.jsx(q,{source:n,lang:t});case"element":return a.jsx(B,{source:n});case"iframe":return a.jsx(F,{source:n,lang:t,title:r});case"standalone":return a.jsx(l,{src:`${m}standalone/demo.html?lang=${t}`,title:r})}}function X({lang:e}){const n=C[e],t=H(e);return a.jsxs("div",{className:"embedding",children:[a.jsxs("header",{className:"embedding-hero",children:[a.jsx("span",{className:"embedding-eyebrow",children:n.eyebrow}),a.jsx("h1",{children:b[e].site.screens.embedding.title}),a.jsx("p",{className:"embedding-lead",children:n.lead}),a.jsx("a",{className:"embedding-back",href:`${x.docs}#embed`,onClick:r=>j(r),children:n.back})]}),a.jsxs("section",{className:"embedding-notation","aria-labelledby":"embedding-notation",children:[a.jsx("h2",{id:"embedding-notation",children:n.notation}),a.jsx(u,{lang:e,language:"notation",text:t,lines:E(t,y)})]}),a.jsx("ol",{className:"embedding-ways",children:A.map((r,d)=>{const s=L(r,t,e),i=r==="npm";return a.jsxs("li",{className:"embedding-way","data-embed-way":r,children:[a.jsxs("div",{className:"embedding-way-head",children:[a.jsx("span",{className:"embedding-way-no",children:String(d+1).padStart(2,"0")}),a.jsx("h2",{children:n.ways[r].name}),a.jsx("p",{children:n.ways[r].note})]}),a.jsxs("div",{className:"embedding-way-body",children:[a.jsx(u,{lang:e,language:i?"javascript":"html",text:s,lines:i?N(s):D(s),className:"embedding-code"}),a.jsx("div",{className:"embedding-figure",children:a.jsx(J,{way:r,source:t,lang:e})})]})]},r)})})]})}export{X as EmbedSample};
