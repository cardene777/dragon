var e=/^\d[\d,]*(?:\.\d+)?/u,d=["cards","squares","bands","rows","treemap"];function n(r){const a=r===void 0?null:e.exec(r);return a?Number(a[0].replaceAll(",","")):void 0}export{d as S,n as a};
