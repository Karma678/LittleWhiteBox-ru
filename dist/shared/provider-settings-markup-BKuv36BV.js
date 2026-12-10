import{n as R,t as te}from"./async-errors-C4kfchr9.js";import{a as q}from"./panel-escape-Barfg0x2.js";import{$ as Te,Bt as F,C as Fe,P as Le,S as ae,b as $e,i as De,mt as w,r as Ie,xt as H,yt as Be}from"./gallery-cache-Cjkcg1wn.js";import{On as se,a as je,h as ze,jn as re,sn as Ge,u as qe}from"./html-escape-BTGZvUKZ.js";import{t as B}from"./gallery-image-codec-Dd0FISPb.js";import{T as ne,a as Pe}from"./draw-common-Du2kmVfI.js";import{t as _e}from"./textarea-autofit-OixiAzbB.js";import{r as Ue}from"./agent-settings-surface-CvZEuIVj.js";import{a as Me,c as Oe,i as Je,l as Re,n as He,o as Ye,r as Ve,s as We}from"./api-preset-page-CrFuk44p.js";function nt({getSettingsDocument:C,updateStatusText:h,runSaveButtonTask:P,withSaveTimeout:N,onCharacterChange:_=()=>{},danbooruReady:A,buildChatGalleryCallbacks:Y,getWorldbooks:V=()=>w().worldbooks,setWorldbooks:W=l=>{w().worldbooks=l}}){const l=globalThis.document,f=e=>C()?.getElementById(e),b=e=>C()?.querySelector(e),K=e=>Array.from(C()?.querySelectorAll(e)||[]),le=e=>f(e)?.value||"",ie=(e,a)=>{const t=f(e);t&&(t.value=String(a))};let g=null,j=null,k=null;function oe(e,a){return Y?Y(e,a):{onUse:(t,s,i)=>R(i?.savedUrl?ne(s,i,{slotId:t}):Pe(s,t),{source:import.meta.url,operation:"useGalleryImage"}),onSave:te(async(t,s)=>{const i=await ae(t);i&&await ne(a,i,{slotId:e,savedUrl:s}),await S()},{source:import.meta.url,operation:"saveGalleryImage"}),onDelete:S,onBecameEmpty:S}}function X(e=0){return!Number.isFinite(e)||e<=0?"0 MB":`${(e/1024/1024).toFixed(1)} MB`}async function S(){const e=f("sd-gallery-container"),a=f("sd-gallery-empty"),t=f("sd-gallery-count"),s=f("sd-gallery-size"),i=f("sd-gallery-cache-days");if(!e||!a||!t||!s)return;i&&(i.value=String(w().cacheDays)),e.textContent="Загрузка...",a.style.display="none";let r={};try{r=await $e()}catch(d){console.warn("[Draw settings] getGallerySummary failed:",d)}const n=Object.keys(r),o=n.reduce((d,p)=>d+(r[p]?.count||0),0),u=n.reduce((d,p)=>d+(r[p]?.totalSize||0),0);if(t.textContent=String(o),s.textContent=X(u),!n.length){e.textContent="",a.style.display="block";return}n.sort((d,p)=>(r[p].latestTimestamp||0)-(r[d].latestTimestamp||0)),e.replaceChildren();for(const d of n){const p=r[d],m=p.slots||{},y=Object.keys(m).sort((D,M)=>(m[M]?.latestTimestamp||0)-(m[D]?.latestTimestamp||0)),v=l.createElement("div");v.className="gallery-char-card";const x=l.createElement("div");x.className="gallery-char-head";const c=l.createElement("div");c.className="gallery-char-name",c.textContent=d;const L=l.createElement("div");L.className="gallery-char-meta",L.textContent=`${p.count||0} шт. · групп: ${y.length} · ${X(p.totalSize||0)}`,x.append(c,L);const $=l.createElement("div");$.className="gallery-slots",y.slice(0,8).forEach((D,M)=>{const I=l.createElement("button");I.type="button",I.className="gallery-slot-btn",I.addEventListener("click",te(async()=>{await Le(m[D].latestImgId,oe,S)},{source:import.meta.url,operation:"callback"}));const z=l.createElement("img");z.className="gallery-slot-thumb",z.alt="",ae(m[D]?.latestImgId).then(G=>{G&&(z.src=Fe(G))}).catch(G=>{console.warn({source:import.meta.url,operation:"renderGalleryManagement"},G)});const O=l.createElement("div");O.className="gallery-slot-title",O.textContent=`Группа картинок ${M+1}`;const J=l.createElement("div");J.className="gallery-slot-sub",J.textContent=`Версий: ${m[D]?.count||1}`,I.append(z,O,J),$.appendChild(I)}),v.append(x,$),e.appendChild(v)}}function Q({keepEmpty:e=!1}={}){const a=new Map((w().characterTags||[]).map(t=>[String(t.id||""),t]).filter(([t])=>t));return K(".sd-char-card").map((t,s)=>{const i={...a.get(String(t.dataset.characterId||""))||{}};return delete i.groupId,Ve({...i,id:t.dataset.characterId||`sd-char-${Date.now()}-${s}`,enabled:Oe(t),name:String(t.querySelector('[data-sd-char-field="name"]')?.value||"").trim(),aliases:String(t.querySelector('[data-sd-char-field="aliases"]')?.value||"").split(",").map(r=>r.trim()).filter(Boolean),type:String(t.querySelector('[data-sd-char-field="type"]')?.value||"girl").trim()||"girl",appearance:String(t.querySelector('[data-sd-char-field="appearance"]')?.value||"").trim(),negativeTags:String(t.querySelector('[data-sd-char-field="negativeTags"]')?.value||"").trim(),danbooruTag:A?String(t.querySelector('[data-sd-char-field="danbooruTag"]')?.value||"").trim():i.danbooruTag,outfits:se(t.querySelector('[data-sd-char-field="outfits"]')?.value||""),dynamicStates:se(t.querySelector('[data-sd-char-field="dynamicStates"]')?.value||"")},t,{keepEmpty:e})}).filter(t=>e||t.name||t.appearance||t.danbooruTag||t.negativeTags||t.aliases.length||t.outfits?.length||t.dynamicStates?.length||t.forms?.length)}function ce(){return g?g.getCharacters():Q()}function de(){return g?g.getGroups():w().characterGroups||[]}function T(){const e=C(),a=b("#sd-shared-character-list"),t=b("#sd-shared-character-toolbar");return!e||!a||!t?null:(g?.document===e||(g?.destroy(),j?.dispose(),j=_e(a),g=Ye({document:e,listElement:a,toolbarElement:t,searchInput:b("#sd-char-search"),readCharacters:Q,renderCard:ve,renderEmpty:fe,onChange:_,notify:{success:s=>F.success(s),warning:s=>F.warning(s),error:s=>F.error(s)}})),g)}function pe(){ue(),g?.destroy(),g=null,j?.dispose(),j=null}function me(){const e=C(),a=b("#sd-group-preset-root"),t=g;return!e||!a||!t?null:k?.document===e?(k.render(),k):(k?.destroy(),k=He({document:e,container:a,getLibrary:()=>t.getLibrary(),syncGroupEnabled:(s,i)=>t.syncGroupEnabled(s,i),runtime:Ue,settings:{get:w},toast:(s,i)=>{(F[i]||F.info).call(F,s)}}),k)}function ue(){k?.destroy(),k=null}function ye(e=[],a){const t=T();t&&t.render({characters:e,groups:a??t.getGroups()})}function fe(){const e=l.createElement("div");e.className="char-empty sd-char-empty";const a=l.createElement("i");a.className="fa-solid fa-user-plus";const t=l.createElement("strong");t.textContent="Персонажей пока нет";const s=l.createElement("p");return s.textContent="Добавьте персонажа и сохраните теги внешности и одежды.",e.append(a,t,s),e}function ve({character:e,ordinal:a}){const t=a-1,s=l.createElement("details");s.className="sd-char-card",s.open=!e.name,s.dataset.characterId=String(e.id||`sd-char-${t+1}`);const i=l.createElement("summary");i.className="sd-char-card-header";const r=l.createElement("div");r.className="sd-char-card-title";const n=l.createElement("i");n.className="fa-solid fa-user-group";const o=l.createElement("span");o.textContent=e.name||`Персонаж ${t+1}`,r.append(n,o);const u=l.createElement("button");u.className="btn btn-danger btn-sm",u.type="button",u.dataset.sdCharDelete=s.dataset.characterId;const d=l.createElement("i");d.className="fa-solid fa-trash";const p=l.createElement("span");p.textContent="Удалить",u.append(d,p);const m=l.createElement("div");m.className="btn-group";const y=We(l,s,{enabled:e.enabled!==!1,label:`Персонаж ${t+1}${e.name?` ${e.name}`:""}`});if(m.append(y),A){const c=l.createElement("button");c.className="btn btn-sm",c.type="button",c.dataset.sdCharDanbooru=s.dataset.characterId,A()||(c.disabled=!0,c.style.opacity="0.35");const L=l.createElement("i");L.className="fa-solid fa-magnifying-glass";const $=l.createElement("span");$.textContent="Danbooru",c.append(L,$),m.append(c)}m.append(u),i.append(r,m);const v=l.createElement("div");v.className="form-row",v.append(E("Имя персонажа","name",e.name||"","Например: Фрейя"),E("Тип","type",e.type||"girl","Например: girl / boy"));const x=E("Название формы (необязательно)","formName",e.formName||"","Название формы");if(s.append(i,v,E("Псевдонимы (через запятую)","aliases",(e.aliases||[]).join(", "),"Например: Фрейка, Freya"),x,Je({document:l,createField:E,values:e}),...A?[E("Danbooru Tag","danbooruTag",e.danbooruTag||"","Необязательно; нужно для совместимости со старой логикой подсказок персонажа")]:[],E("Референсы одежды (по одному на строку; # в начале строки отключает)","outfits",re(e.outfits||[]),"школьная форма = white shirt, pleated skirt",{multiline:!0}),E(`${qe.title} (по одному на строку; # в начале строки отключает)`,"dynamicStates",re(e.dynamicStates||[]),"румянец = blush, looking away",{multiline:!0}),Me({document:l,forms:e.forms||[],createField:E})),A){const c=l.createElement("div");c.className="danbooru-panel hidden",c.dataset.charId=s.dataset.characterId,s.appendChild(c)}return s.appendChild(ze(l)),s.addEventListener("input",c=>{c.target.dataset.sdCharField==="name"&&(o.textContent=c.target.value||`Персонаж ${t+1}`)}),s}function E(e,a,t,s,i={}){const r=l.createElement("div");r.className="form-group";const n=l.createElement("label");n.className="form-label",n.textContent=e,r.appendChild(n);const o=l.createElement(i.multiline?"textarea":"input");return o.className="input",o.dataset[i.dataKey||"sdCharField"]=a,o.placeholder=s,i.multiline?(o.rows=1,o.setAttribute("data-autofit",""),o.textContent=String(t||"")):(o.type="text",o.value=String(t||"")),r.appendChild(o),r}function ge(){T()?.addCharacter()}function he(){const e=T(),a=e?e.getCharacters({keepEmpty:!0}):[];if(!a.length){F.warning("Нет персонажей для очистки");return}confirm(`Удалить всех персонажей (${a.length})? Группы сохранятся; изменения вступят в силу только после нажатия «Сохранить персонажей».`)&&e.clearCharacters()}function be(){T()?.openExportDialog()}async function xe(e){const a=e?.files?.[0];try{a&&await T()?.importFile(a)}finally{e&&(e.value="")}}function we(e=""){T()?.deleteCharacters([String(e||"")])}function Z(e={start:"",end:""}){const a=f("sd-filter-rules-list");if(!a)return;const t=l.createElement("div");t.className="filter-rule-row";const s=l.createElement("input");s.type="text",s.placeholder="Начальная метка",s.value=String(e.start||""),s.dataset.sdFilterField="start";const i=l.createElement("span");i.className="rule-arrow",i.textContent="→";const r=l.createElement("input");r.type="text",r.placeholder="Конечная метка",r.value=String(e.end||""),r.dataset.sdFilterField="end";const n=l.createElement("input");n.type="checkbox",n.className="rule-keep",n.title="Отправить ИИ",n.setAttribute("aria-label","Отправить ИИ"),n.checked=e.keep===!0,n.dataset.sdFilterField="keep";const o=l.createElement("button");o.type="button",o.className="btn-del-rule",o.textContent="×",o.addEventListener("click",()=>t.remove()),t.append(je(l),s,i,r,n,o),a.appendChild(t)}function Ee(e=[]){const a=f("sd-filter-rules-list");a&&(a.textContent="",(Array.isArray(e)&&e.length?e:Ge).forEach(t=>Z(t)))}function Ce(){return K("#sd-filter-rules-list .filter-rule-row").map(e=>{const a={start:String(e.querySelector('[data-sd-filter-field="start"]')?.value||"").trim(),end:String(e.querySelector('[data-sd-filter-field="end"]')?.value||"").trim()};return e.querySelector('[data-sd-filter-field="keep"]')?.checked&&(a.keep=!0),a}).filter(e=>e.start||e.end)}function ke(e,a){const t=JSON.parse(e);if(!t.entries||typeof t.entries!="object")throw new Error("Файл не является лорбуком (нет поля entries)");const s=[];for(const[i,r]of Object.entries(t.entries)){if(!r||typeof r!="object")continue;const n=String(r.content||"").trim();n&&s.push({uid:Number(i),comment:String(r.comment||""),key:Array.isArray(r.key)?r.key:r.key?[r.key]:[],keysecondary:Array.isArray(r.keysecondary)?r.keysecondary:[],constant:r.constant===!0,disable:r.disable===!0,content:n,order:r.order??100})}if(!s.length)throw new Error("В лорбуке нет допустимых записей (у всех записей отсутствует content)");return{name:a,uploadedAt:Date.now(),entries:s}}async function ee(e){const a=V()||{},t=Array.isArray(a.uploadedBooks)?[...a.uploadedBooks]:[],s=[];let i=0;for(const r of Array.from(e||[])){if(!r.name.toLowerCase().endsWith(".json")){s.push(`${r.name}: не файл .json`);continue}try{const n=ke(await r.text(),r.name),o=t.findIndex(u=>u.name===n.name);o>=0?t[o]=n:t.push(n),i++}catch(n){s.push(`${r.name}: ${n?.message||"не удалось разобрать"}`)}}if(W({...a,uploadedBooks:t}),U(t),i>0&&h("sd-worldbook-status","success",`Прочитано лорбуков: ${i}. Нажмите «Сохранить настройки»`),s.length){const r=f("sd-wb-entries");if(r){const n=r.ownerDocument.createElement("p");n.className="form-hint",n.style.color="var(--danger)",n.textContent=s.join(`
`),r.replaceChildren(n)}}}function U(e=[]){const a=f("sd-wb-uploaded-list");if(!a)return;const t=Array.isArray(e)?e:[];if(!t.length){const r=a.ownerDocument.createElement("p");r.className="form-hint",r.textContent="Лорбуки пока не загружены",a.replaceChildren(r);const n=f("sd-wb-entries");if(n){const o=n.ownerDocument.createElement("p");o.className="form-hint",o.textContent="Сначала загрузите лорбук",n.replaceChildren(o)}return}const s=a.ownerDocument,i=t.map((r,n)=>{const o=Array.isArray(r.entries)?r.entries:[],u=o.filter(x=>!x.disable).length,d=s.createElement("div");d.className="wb-book-item",d.dataset.index=String(n);const p=s.createElement("span");p.className="wb-book-name",p.textContent=r.name||`Лорбук ${n+1}`;const m=s.createElement("span");m.className="wb-book-count",m.textContent=`Записей: ${u}/${o.length}`;const y=s.createElement("button");y.className="wb-book-delete",y.dataset.index=String(n),y.type="button",y.title="Убрать";const v=s.createElement("i");return v.className="fa-solid fa-xmark",y.append(v),d.append(p,m,y),d});a.replaceChildren(...i),a.querySelectorAll(".wb-book-item").forEach(r=>{r.addEventListener("click",n=>{if(n.target.closest(".wb-book-delete"))return;const o=t[Number(r.dataset.index)];o&&Se(o)})}),a.querySelectorAll(".wb-book-delete").forEach(r=>{r.addEventListener("click",n=>{n.stopPropagation();const o=V()||{},u=Array.isArray(o.uploadedBooks)?[...o.uploadedBooks]:[];u.splice(Number(r.dataset.index),1),W({...o,uploadedBooks:u}),U(u),h("sd-worldbook-status","","Удалено. Нажмите «Сохранить настройки»")})})}function Se(e){const a=f("sd-wb-entries");if(!a)return;const t=Array.isArray(e.entries)?e.entries:[];if(!t.length){const n=a.ownerDocument.createElement("p");n.className="form-hint",n.textContent=`${e.name||"Лорбук"}: нет записей`,a.replaceChildren(n);return}const s=a.ownerDocument,i=s.createElement("p");i.className="form-hint",i.style.marginBottom="8px",i.textContent=`${e.name||"Лорбук"} (записей: ${t.length})`;const r=t.map(n=>{const o=n.disable?"disabled":n.constant?"constant":"normal",u=n.disable?"Отключена":n.constant?"Постоянная":"По ключевым словам",d=(n.key||[]).filter(Boolean).join(", "),p=s.createElement("div");p.className="wb-entry-item";const m=s.createElement("div");m.className=`wb-lamp ${o}`,m.title=u;const y=s.createElement("div");y.className="wb-entry-info";const v=s.createElement("div");if(v.className="wb-entry-title",v.textContent=n.comment||"(без названия)",y.append(v),d){const c=s.createElement("div");c.className="wb-entry-keys",c.textContent=`Ключевые слова: ${d}`,y.append(c)}const x=s.createElement("div");return x.className="wb-entry-preview",x.textContent=String(n.content||"").slice(0,200),y.append(x),p.append(m,y),p});a.replaceChildren(i,...r)}function Ne(){const e=f("sd-wb-dropzone"),a=f("sd-wb-file-input");!e||!a||(e.addEventListener("click",()=>a.click()),e.addEventListener("dragover",t=>{t.preventDefault(),e.classList.add("dragover")}),e.addEventListener("dragleave",()=>e.classList.remove("dragover")),e.addEventListener("drop",t=>{t.preventDefault(),e.classList.remove("dragover"),t.dataTransfer?.files?.length&&R(ee(t.dataTransfer.files),{source:import.meta.url,operation:"callback"})}),a.addEventListener("change",()=>{a.files?.length&&R(ee(a.files),{source:import.meta.url,operation:"callback"}),a.value=""}))}function Ae(){b("#sd-gallery-refresh")?.addEventListener("click",async()=>{await S()}),b("#sd-gallery-save-cache-days")?.addEventListener("click",async e=>{const a=Be(le("sd-gallery-cache-days"),w().cacheDays);await P(e.currentTarget,()=>H(t=>{t.cacheDays=a},"Настройки автоочистки сохранены",{notify:!1,silent:!1}),{statusElementId:"sd-gallery-status",pendingText:"Сохранение...",successText:`Автоочистка настроена на ${a} дн.`,errorText:"Не удалось сохранить, повторите попытку"})&&ie("sd-gallery-cache-days",a)}),b("#sd-gallery-save-as-jpeg")?.addEventListener("change",async e=>{const a=e.currentTarget,t=a.checked===!0;a.disabled=!0;const s=await N(H(i=>{i.saveAsJpeg=t},"Сохранено",{notify:!1,silent:!1}));h("sd-gallery-status",s?"success":"error",s?B.saved:B.saveFailed),a.checked=w().saveAsJpeg===!0,a.disabled=!1}),Re({autoSave:b("#sd-gallery-auto-save"),folder:b("#sd-gallery-save-by-folder"),openButton:b("#sd-gallery-open-folder"),getSettings:w,saveSettings:e=>N(H(e,"Сохранено",{notify:!1,silent:!1})),report:(e,a)=>h("sd-gallery-status",e==="info"?"":e,a),openFolder:Te}),b("#sd-gallery-clear-expired")?.addEventListener("click",async()=>{h("sd-gallery-status","","Очистка...");try{h("sd-gallery-status","success",`Очищено или уменьшено записей: ${await De(w().cacheDays)}`),await S()}catch(e){console.warn("[Draw settings] clearExpiredCache failed:",e),h("sd-gallery-status","error","Не удалось очистить, повторите попытку")}}),b("#sd-gallery-clear-all")?.addEventListener("click",async()=>{if(confirm("Очистить все записи о картинках? Файлы, сохранённые на сервере, не будут удалены.")){h("sd-gallery-status","","Удаление всех записей...");try{await Ie(),h("sd-gallery-status","success","Очищено"),await S()}catch(e){console.warn("[Draw settings] clearAllCache failed:",e),h("sd-gallery-status","error","Не удалось очистить, повторите попытку")}}})}return{bindGallery:Ae,renderGalleryManagement:S,ensureCharacterLibraryUi:T,destroyCharacterLibraryUi:pe,ensureGroupPresetBinding:me,renderCharacterTagList:ye,get characterLibraryUi(){return g},getSharedCharacterTagsFromForm:ce,getSharedCharacterGroupsFromForm:de,addCharacterTagDraft:ge,clearCharacterTagsDraft:he,exportSharedCharacterTags:be,importSharedCharacterTags:xe,deleteCharacterTagDraft:we,renderFilterRuleRow:Z,renderFilterRules:Ee,collectFilterRules:Ce,renderUploadedBooks:U,bindWorldbookUploadEvents:Ne}}function lt(C,{danbooru:h=!1}={}){const P={filter:`
                <details class="card prompt-advanced-card">
                    <summary class="prompt-card-header">
                        <div class="card-title"><i class="fa-solid fa-filter"></i> Правила фильтрации сообщений</div>
                        <span class="chain-toggle-icon" aria-hidden="true"></span>
                    </summary>
                    <p class="form-hint" style="margin-bottom:8px;">Перед отправкой убирать из сообщений RP найденные помехи, например блоки размышлений. Пустое начало — фильтровать с начала сообщения; пустой конец — фильтровать до конца сообщения.<br>По умолчанию совпавший текст не читается ИИ и в него не вставляются картинки; после отметки «Отправлять ИИ» текст читается ИИ, но вставка картинок по-прежнему запрещена. Часто нужно для оформления диалогов и т. п.</p>
                    <div class="filter-rule-head" aria-hidden="true"><span>Отправить ИИ</span></div>
                    <div id="sd-filter-rules-list"></div>
                    <div class="btn-group" style="margin-top:8px;">
                        <button id="sd-filter-add" class="btn btn-sm">+ Добавить правило</button>
                        <button id="sd-filter-reset" class="btn btn-sm">Вернуть по умолчанию</button>
                    </div>
                    <div class="action-status-row">
                        <div class="btn-group">
                            <button id="sd-filter-save" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Сохранить правила</button>
                        </div>
                        <div id="sd-filter-status" class="status-text"></div>
                    </div>
                </details>
`,worldbook:`
                <div class="view-header">
                    <h2 class="view-title">Лорбук</h2>

                </div>

                <div class="card">
                    <div class="card-title">Текущий лорбук SillyTavern</div>
                    <label class="check-row"><input type="checkbox" id="sd-shared-use-worldinfo"> Использовать текущий лорбук SillyTavern</label>
                    <p class="form-hint" style="margin-left:12px;">Использовать лорбуки, включённые в SillyTavern сейчас: записи с синим и зелёным индикатором сканируются по штатным правилам SillyTavern и затем вставляются.</p>
                </div>

                <div class="card">
                    <div class="card-title">Лорбуки, загруженные для рисования</div>
                    <label class="check-row"><input type="checkbox" id="sd-wb-enabled"> Включить лорбуки, загруженные для рисования</label>
                    <p class="form-hint" style="margin-left:12px;">Поддерживается упрощённая фильтрация постоянных записей, записей по ключевым словам и отключённых; можно включать одновременно с текущим лорбуком SillyTavern.</p>
                    <p class="form-hint" style="margin-top:12px;">Поддерживаются файлы лорбуков .json, экспортированные из SillyTavern; можно выбрать несколько.</p>
                    <input type="file" id="sd-wb-file-input" multiple accept=".json" style="display:none;">
                    <div id="sd-wb-dropzone" class="wb-dropzone">
                        <i class="fa-solid fa-cloud-arrow-up" style="font-size:24px;opacity:0.5;"></i>
                        <p>Нажмите или перетащите сюда файлы .json</p>
                    </div>
                    <div id="sd-wb-uploaded-list" class="wb-book-list" style="margin-top:12px;"></div>
                </div>

                <div class="card">
                    <div class="card-title">Настройки фильтрации</div>
                    <div class="form-group">
                        <label class="form-label">Режим фильтрации</label>
                        <select id="sd-wb-filter-mode" class="input">
                            <option value="auto">Автоматический (упрощённая фильтрация по ключевым словам)</option>
                            <option value="all_active">Все активные записи</option>
                        </select>
                        <p class="form-hint">Автоматический режим: постоянные записи вставляются всегда; обычные записи — при совпадении ключевых слов; отключённые записи пропускаются. Это упрощённые правила модуля рисования, они не полностью совпадают со штатной работой лорбуков SillyTavern.</p>
                    </div>
                </div>

                <div class="card">
                    <div class="card-title">Просмотр записей</div>
                    <p class="form-hint">Нажмите на загруженный лорбук, чтобы просмотреть его записи</p>
                    <div id="sd-wb-entries" class="wb-entry-list">
                        <p class="form-hint">Сначала загрузите лорбук</p>
                    </div>
                </div>

                <div class="action-status-row">
                    <div class="btn-group">
                        <button class="btn btn-primary" type="button" data-sd-save-shared="" data-sd-status="sd-worldbook-status"><i class="fa-solid fa-floppy-disk"></i> Сохранить настройки</button>
                    </div>
                    <div id="sd-worldbook-status" class="status-text"></div>
                </div>
`,characters:`
                <div class="view-header">
                    <h2 class="view-title">Библиотека персонажей</h2>

                </div>

                <div class="char-management-layout sticky-tools"><div class="char-quick-tools"><input aria-label="Поиск персонажей" id="sd-char-search" type="text" class="input" placeholder="Поиск по имени, псевдониму или тегам персонажа"><button id="sd-shared-char-add" class="btn btn-sm" type="button"><i class="fa-solid fa-plus"></i> Добавить персонажа</button><button class="btn btn-sm btn-primary" type="button" data-sd-save-shared=""><i class="fa-solid fa-floppy-disk"></i> Сохранить персонажей</button></div>
                    <details class="draw-disclosure char-library-options"><summary>Настройки библиотеки персонажей</summary><aside class="char-management-sidebar">
                        <div class="card">
                            <div class="card-title">Обзор персонажей</div>
                            <div class="char-summary-grid">
                                <div class="char-summary-item">
                                    <div class="char-summary-label">Всего персонажей</div>
                                    <div id="sd-draw-summary-characters-side" class="char-summary-value accent">0</div>
                                </div>
                                <div class="char-summary-item">
                                    <div class="char-summary-label">Текущий пресет</div>
                                    <div id="sd-draw-summary-preset" class="char-summary-value">По умолчанию</div>
                                </div>
                            </div>
                        </div>
                        <div class="card">
                            <div class="card-title">Импорт и экспорт</div>
                            <div class="btn-group">

                                <button id="sd-shared-char-clear" class="btn btn-danger btn-sm" type="button"><i class="fa-solid fa-trash-can"></i> Очистить всё</button>
                                <button id="sd-shared-char-export" class="btn btn-sm" type="button"><i class="fa-solid fa-upload"></i> Экспортировать</button>
                                <label class="btn btn-sm" style="cursor:pointer;"><i class="fa-solid fa-download"></i> Импортировать<input type="file" id="sd-shared-char-import" accept=".json" style="display:none;"></label>

                            </div>
                            <p class="form-hint" style="margin-top:10px;">Имя, псевдонимы, внешность, референсы одежды, динамические теги и негативные теги персонажа напрямую используются при рисовании.</p>
                        </div>
                        <div class="card">
                            <div id="sd-group-preset-root"></div>
                        </div>
${h?`                        <div class="card">
                            <div class="card-title">База Danbooru</div>
                            <label class="check-row">
                                <input type="checkbox" id="sd-danbooru-local">
                                <span>Включить локальную базу персонажей</span>
                            </label>
                            <div id="sd-danbooru-local-status" class="status-text">Не загружено</div>
                            <p class="form-hint">После включения персонажей и их официальные теги можно искать офлайн, а фиксированная внешность заполняется автоматически.</p>
                        </div>
`:""}
                    </aside></details>

                    <section class="char-management-main">
                        <div class="card char-list-card">
                            <div class="char-list-card-header">
                                <div>
                                    <div class="card-title">Список персонажей</div>

                                </div>
                                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">

                                    <div id="sd-draw-character-result-count" class="char-list-count">0 / 0</div>
                                </div>
                            </div>
                            <div id="sd-shared-character-toolbar"></div>
                            <div class="char-list-body">
                                <div id="sd-shared-character-list" class="char-grid"></div>
                            </div>
                        </div>
                    </section>
                </div>
`,gallery:`
                <div class="view-header">
                    <h2 class="view-title">Управление картинками</h2>

                </div>

                <div class="card" style="margin-bottom:20px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
                        <div style="display:flex;gap:32px;">
                            <div style="text-align:center;">
                                <div style="font-size:28px;font-weight:700;color:var(--accent);" id="sd-gallery-count">0</div>
                                <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">Количество картинок</div>
                            </div>
                            <div style="text-align:center;">
                                <div style="font-size:28px;font-weight:700;" id="sd-gallery-size">0 MB</div>
                                <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">Занято места</div>
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:6px;background:var(--bg-input);padding:6px 10px;border-radius:8px;border:1px solid var(--border);">
                                <span style="font-size:12px;color:var(--text-secondary);">Автоочистка</span>
                                <input id="sd-gallery-cache-days" type="number" class="input" style="width:50px;padding:4px 6px;min-height:28px;text-align:center;" value="3" min="1" max="30">
                                <span style="font-size:12px;color:var(--text-secondary);">дн.</span>
                                <button id="sd-gallery-save-cache-days" class="btn btn-sm btn-icon" style="min-height:28px;width:28px;padding:0;"><i class="fa-solid fa-check"></i></button>
                            </div>
                            <div id="sd-gallery-status" class="status-text" style="flex:1 1 220px;min-width:180px;margin-top:0;"></div>
                            <button id="sd-gallery-clear-expired" class="btn btn-sm"><i class="fa-solid fa-broom"></i> Удалить старые</button>
                            <button id="sd-gallery-clear-all" class="btn btn-sm btn-danger"><i class="fa-solid fa-trash"></i> Очистить всё</button>
                            <button id="sd-gallery-refresh" class="btn btn-sm"><i class="fa-solid fa-arrows-rotate"></i> Обновить</button>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;margin-top:12px;font-size:12px;color:var(--text-secondary);">
                        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                            <input id="sd-gallery-save-as-jpeg" type="checkbox" aria-describedby="sd-gallery-jpeg-hint">
                            <span data-gallery-jpeg-label></span>
                        </label>
                        <span id="sd-gallery-jpeg-hint" data-gallery-jpeg-hint></span>
                    </div>
                    <div style="display:grid;gap:8px;margin-top:8px;font-size:12px;color:var(--text-secondary);">
                        <div>
                            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                                <input id="sd-gallery-auto-save" type="checkbox" aria-describedby="sd-gallery-auto-save-hint">
                                <span data-image-save-auto-label></span>
                            </label>
                            <span id="sd-gallery-auto-save-hint" data-image-save-auto-hint style="display:block;margin-left:22px;"></span>
                        </div>
                        <div>
                            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                                <input id="sd-gallery-save-by-folder" type="checkbox" aria-describedby="sd-gallery-save-by-folder-hint">
                                <span data-image-save-folder-label></span>
                            </label>
                            <span id="sd-gallery-save-by-folder-hint" data-image-save-folder-hint style="display:block;margin-left:22px;"></span>
                        </div>
                        <div><button id="sd-gallery-open-folder" class="btn btn-sm" type="button">Открыть папку</button></div>
                    </div>
                </div>

                <div id="sd-gallery-container" class="gallery-grid"></div>
                <div id="sd-gallery-empty" class="gallery-empty" style="display:none;">
                    <i class="fa-solid fa-images"></i>
                    <div>Картинок пока нет</div>
                    <p>Здесь появляются иллюстрации, созданные для сообщений; щёлкните миниатюру, чтобы открыть общую галерею и посмотреть историю версий</p>
                </div>
`};for(const N of C.querySelectorAll("[data-draw-shared-section]"))N.innerHTML=P[N.dataset.drawSharedSection];for(const[N,_]of[["gallery-jpeg-label",B.label],["gallery-jpeg-hint",`${B.hint} ${B.warning}`],["image-save-auto-label",q.autoLabel],["image-save-auto-hint",q.autoHint],["image-save-folder-label",q.folderLabel],["image-save-folder-hint",q.folderHint]])C.querySelectorAll(`[data-${N}]`).forEach(A=>{A.textContent=_})}export{nt as n,lt as t};
