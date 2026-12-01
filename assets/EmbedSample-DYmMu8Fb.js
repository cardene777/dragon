import{c0 as e,b$ as f,c1 as b,c2 as x,c7 as s,c8 as j}from"./index-Bs2B1W1U.js";import{d as E,m as y}from"./embed-DMGDGIoF.js";const w=`sequence 注文を受ける
box shop as お店
box api as 注文の窓口
step 注文する
  shop -> api: 注文を送る
step 受け付ける
  api -> shop: 受付の番号を返す
`,S=`sequence Take an order
box shop as Shop
box api as Order API
step Place the order
  shop -> api: Send the order
step Accept it
  api -> shop: Return the order number
`,v=`<dg-sequence title="注文を受ける" data-header>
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
`,N=`<dg-sequence title="Take an order" data-header>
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
`,D={ja:{eyebrow:"組み込み",lead:"下の記法の図を、外の頁に置く5つの置き方で並べた。どの図も帯からコード、エディタ、コピー、エクスポート、拡大を使える。",back:"← 使い方の組み込みの節に戻る",notation:"見本の記法",ways:{script:{name:"scriptの1行",note:'<pre class="dragon">の塊に属性data-headerを付けると、入口がその塊に帯を付ける。'},npm:{name:"SDKの関数",note:"SDKの関数mountDragonが、要素に帯つきの図を置く。"},element:{name:"Web Component",note:"defineDragonElementで登録した要素<dragon-diagram>が、中の字を記法として読んで図を置く。"},iframe:{name:"iframe",note:"embedUrlが作った埋め込みの頁のURLを、iframeで開く。"},standalone:{name:"standalone",note:"通信しないstandaloneのfolderを頁の隣に置き、HTMLの形の図を描く。"}}},en:{eyebrow:"Embedding",lead:"The diagram below, placed on a page in each of the five ways. Every one has the bar with Code, Editor, Copy, Export and expand.",back:"← Back to the embedding section of the docs",notation:"Sample notation",ways:{script:{name:"One script line",note:'Add data-header to a <pre class="dragon"> block and the script puts the bar on that block.'},npm:{name:"The SDK function",note:"The SDK function mountDragon puts the diagram with its bar in an element."},element:{name:"Web Component",note:"The <dragon-diagram> element registered by defineDragonElement reads the text inside as the notation."},iframe:{name:"iframe",note:"Open the embed page URL made by embedUrl in an iframe."},standalone:{name:"standalone",note:"Put the offline standalone folder beside the page and draw the HTML-form diagram."}}}},m="/dragon/",$="0.95.0".split(".").slice(0,2).join("."),T=["script","npm","element","iframe","standalone"],O=n=>(n==="en"?S:w).trimEnd(),k=n=>(n==="en"?N:v).trimEnd(),u=n=>(n.split(`
`)[0]??"").replace(/^\S+\s*/u,"").trim(),C=(n,t)=>n.split(`
`).map(r=>r===""?r:`${t}${r}`).join(`
`);function R(n,t,r){switch(n){case"script":return[`<script type="module" src="https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@${$}/dist/cdn/dragon.js"><\/script>`,"",'<pre class="dragon" data-header>',t,"</pre>"].join(`
`);case"npm":return['import { mountDragon } from "@cardenelabs/dragon/embed";',"",'const source = await (await fetch("sample.dragon")).text();','const host = document.getElementById("figure");','if (host === null) throw new Error("#figure not found");',`mountDragon(host, source, { lang: "${r}" });`].join(`
`);case"element":return['<script type="module">','  import { defineDragonElement } from "@cardenelabs/dragon/embed";',"  defineDragonElement();","<\/script>","","<dragon-diagram>",C(t,"  "),"</dragon-diagram>"].join(`
`);case"iframe":return[`<iframe id="figure" title="${u(t)}" allow="clipboard-write" style="width: 100%; height: 640px; border: 0"></iframe>`,"",'<script type="module">','  import { embedUrl } from "@cardenelabs/dragon";',"",'  const source = await (await fetch("sample.dragon")).text();','  const frame = document.getElementById("figure");',`  frame.src = await embedUrl(source, { lang: "${r}" });`,"<\/script>"].join(`
`);case"standalone":return['<script src="standalone/dragon.js"><\/script>',"",k(r)].join(`
`)}}function l({src:n,title:t}){const r=s.useRef(null);return s.useEffect(()=>{const a=r.current;if(a===null)return;let d,o;const c=()=>{const i=a.contentDocument?.body;if(!i)return;const p=()=>{const h=i.firstElementChild?.offsetHeight??0;h>0&&(a.style.height=`${h}px`)},g=()=>{d?.disconnect(),d=new ResizeObserver(p),i.firstElementChild&&d.observe(i.firstElementChild),p()};o?.disconnect(),o=new MutationObserver(g),o.observe(i,{childList:!0}),g()};return a.addEventListener("load",c),()=>{a.removeEventListener("load",c),d?.disconnect(),o?.disconnect()}},[n]),e.jsx("iframe",{ref:r,className:"embedding-frame",title:t,src:n,allow:"clipboard-write"})}function A({lang:n,title:t}){return e.jsx(l,{src:`${m}script/demo.html?lang=${n}`,title:t})}function U({source:n,lang:t}){const r=s.useRef(null);return s.useEffect(()=>{if(r.current===null)return;const a=y(r.current,n,{lang:t});return()=>a.destroy()},[n,t]),e.jsx("div",{ref:r,"data-embed":"figure"})}function H({source:n}){const t=s.useRef(null);return s.useEffect(()=>{if(t.current===null)return;E();const r=document.createElement("dragon-diagram");return r.textContent=n,t.current.replaceChildren(r),()=>r.remove()},[n]),e.jsx("div",{ref:t})}function I({source:n,lang:t,title:r}){const[a,d]=s.useState(null);return s.useEffect(()=>{let o=!0;return j(n,{base:`${location.origin}${m}`,lang:t}).then(c=>{o&&d(c)}),()=>{o=!1}},[n,t]),a===null?e.jsx("div",{className:"embedding-frame"}):e.jsx(l,{src:a,title:r})}function L({way:n,source:t,lang:r}){const a=u(t);switch(n){case"script":return e.jsx(A,{lang:r,title:a},r);case"npm":return e.jsx(U,{source:t,lang:r});case"element":return e.jsx(H,{source:t});case"iframe":return e.jsx(I,{source:t,lang:r,title:a});case"standalone":return e.jsx(l,{src:`${m}standalone/demo.html?lang=${r}`,title:a})}}function F({lang:n}){const t=D[n],r=O(n);return e.jsxs("div",{className:"embedding",children:[e.jsxs("header",{className:"embedding-hero",children:[e.jsx("span",{className:"embedding-eyebrow",children:t.eyebrow}),e.jsx("h1",{children:f[n].site.screens.embedding.title}),e.jsx("p",{className:"embedding-lead",children:t.lead}),e.jsx("a",{className:"embedding-back",href:`${b.docs}#embed`,onClick:a=>x(a),children:t.back})]}),e.jsxs("section",{className:"embedding-notation","aria-labelledby":"embedding-notation",children:[e.jsx("h2",{id:"embedding-notation",children:t.notation}),e.jsx("pre",{children:e.jsx("code",{children:r})})]}),e.jsx("ol",{className:"embedding-ways",children:T.map((a,d)=>e.jsxs("li",{className:"embedding-way","data-embed-way":a,children:[e.jsxs("div",{className:"embedding-way-head",children:[e.jsx("span",{className:"embedding-way-no",children:String(d+1).padStart(2,"0")}),e.jsx("h2",{children:t.ways[a].name}),e.jsx("p",{children:t.ways[a].note})]}),e.jsxs("div",{className:"embedding-way-body",children:[e.jsx("pre",{className:"embedding-code",children:e.jsx("code",{children:R(a,r,n)})}),e.jsx("div",{className:"embedding-figure",children:e.jsx(L,{way:a,source:r,lang:n})})]})]},a))})]})}export{F as EmbedSample};
