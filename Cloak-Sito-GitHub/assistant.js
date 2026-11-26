(() => {
  const byId = id => document.getElementById(id);
  const launcher = byId('ask'), panel = byId('advisor'), log = byId('dialogue');
  const form = byId('ask-form'), input = form.querySelector('input');
  const topics = [
  [
    "word",
    "word;docx;documento word;word document",
    "Con un DOCX puoi preparare una copia in cui i dati selezionati sono sostituiti con token. Controlla il documento risultante prima di condividerlo.",
    "With a DOCX, prepare a copy that replaces the selected values with tokens. Check the resulting document before sharing."
  ],
  [
    "excel",
    "excel;xlsx;foglio di calcolo;spreadsheet",
    "Per un XLSX puoi preparare una copia con i valori selezionati sostituiti nelle celle testuali. Controlla fogli, formule e risultato prima di usare la copia con l’AI.",
    "For an XLSX, prepare a copy with selected values replaced in text cells. Review the sheets, formulas and output before using it with an AI tool."
  ],
  [
    "pdf",
    "pdf;in pdf",
    "Per un PDF, parti da un file con testo selezionabile e verifica la copia protetta. Se invece le pagine sono fotografie o scansioni, serve una prova dedicata.",
    "For a PDF, start with selectable text and review the protected copy. Image-only pages or scans require a separate check."
  ],
  [
    "forgot",
    "password dimenticata;perso la password;dimentico la password;forgot my password;lost my password",
    "La password del vault non è recuperabile dal team. Reimpostare il vault comporta la perdita delle corrispondenze salvate: per un vault in uso contatta il supporto prima di procedere.",
    "The team cannot recover the vault password. Resetting the vault loses its stored mappings, so contact support before resetting an active vault."
  ],
  [
    "intro",
    "cos e cloak;cos e;cos e questo;a cosa serve;cosa fa;che fa;come funziona;come si usa;in cosa consiste;spiegami;che cos e;che roba;che sarebbe;what is cloak;what s cloak;what does cloak do;what does it do;what is it;how does it work;how does cloak work;what is this;che prodotto;cosa fate;che fate;spiegamelo;che cosa sarebbe;descrivimi cloak;conoscere cloak;conosci cloak;cosa siete;parlami di cloak;tell me about cloak;explain cloak;what s this;di che si tratta;di cosa si tratta;a che serve;come funziona cloak;come funziona il prodotto;cosa fai;che fai;cosa puoi fare;che puoi fare;che sai fare;chi sei;what can you do;who are you;how do i use it;come funziona esattamente",
    "Cloak prepara un testo prima che tu lo condivida con un’AI. Individua dati come nomi e IBAN, ti permette di sostituirli con segnaposto e di rileggere in locale la risposta con i valori originali.",
    "Cloak prepares text before you share it with an AI tool. It finds details such as names and IBANs, lets you replace them with placeholders and can restore the original values locally in the reply."
  ],
  [
    "value",
    "perche;vantaggi;vantaggio;beneficio;perche usarlo;perche dovrei;mi serve;mi aiuta;benefit;why use;why would;useful;quale problema;risolve;conveniente;perche dovrei usarlo;che vantaggio;benefits;mi conviene;che utilita;why cloak",
    "Se usi l’AI per riassumere documenti o scrivere email, puoi conservare il contesto del lavoro e togliere i riferimenti al cliente. Eviti di sostituire ogni nome a mano e puoi ricostruire la risposta sul tuo PC.",
    "When drafting emails or summarising documents, you can keep the work context while masking client details. That saves manual substitutions and lets you read the reply locally with the originals."
  ],
  [
    "audience",
    "per chi;a chi;chi puo;chi usa;a chi si rivolge;settori;destinatari;who is it for;who uses;industries;suitable;team;azienda;aziende;pmi;freelance",
    "È pensato per persone e team che usano l’AI su materiale riservato. Per esempio uno studio legale può riassumere una clausola e uno studio contabile può preparare un sollecito senza condividere i riferimenti del cliente.",
    "It is designed for people and teams working with confidential material in AI tools. A law firm can summarise a clause, or an accountant can draft a payment reminder while masking client details."
  ],
  [
    "data",
    "quali dati;quali informazioni;cosa rileva;cosa riconosce;cosa protegge;cosa nasconde;dati sensibili;riconosce;rileva;what data;what can it detect;sensitive data;detects;personal data;codice fiscale;partita iva;iban;telefono;nomi;indirizzi;email addresses;dati rileva;dati riconosce;campi;quali campi;informazioni sensibili;dati personali",
    "Il rilevatore cerca, tra gli altri, nomi, email, IBAN e identificativi. Usa anche il contesto, per esempio un valore preceduto da «ID cliente». La revisione serve a decidere quali corrispondenze proteggere.",
    "The detector looks for names, email addresses, IBANs and identifiers, among other fields. It also uses context, such as a value labelled “customer ID”. Review the matches to decide which ones to protect."
  ],
  [
    "tokens",
    "token;tokenizzazione;segnaposto;pseudonimizzazione;placeholder;tokenization;anonymisation;anonimizza;anonimizzazione;mascheramento",
    "Un token è un segnaposto. «Mario Rossi» può diventare [NAME_01]. L’AI può usare quel riferimento nella risposta e Cloak può ricollegarlo al nome sul tuo dispositivo. Si tratta di una sostituzione reversibile.",
    "A token is a placeholder. “Mario Rossi” can become [NAME_01]. The AI can use that reference in its reply, and Cloak can map it back to the name on your device. The substitution is reversible."
  ],
  [
    "restore",
    "ripristino;ripristina;rimettere;rivedere;recupero i nomi;originali;restore;restore names;get the originals back;read the reply;risposta leggibile;nomi veri",
    "Quando la risposta contiene un token conosciuto, Cloak usa la corrispondenza salvata sul dispositivo per mostrarti il valore originale. Un token riscritto dall’AI potrebbe richiedere una verifica manuale.",
    "When a reply contains a known token, Cloak uses the mapping on the device to display the original value. A token rewritten by the AI may need manual review."
  ],
  [
    "privacy",
    "privacy;dove finiscono;dove vanno;escono;chi vede;cosa vede;chi legge;vede chatgpt;vede l ai;inviati;inviate;cloud;where does;where do;what does chatgpt see;who sees;leave my;sent to;what is sent;what can the ai see;locale;localmente;vede i nomi;vede il nome;legge i miei dati;cosa riceve;riceve chatgpt;chatgpt riceve;chi puo vedere;dati lasciano;dati escono;escono dal pc;resta sul pc;who can read;see my name;who gets;leave the device;what leaves;who has access",
    "Il rilevamento avviene sul dispositivo. Il servizio AI vede il testo che decidi di inviare, inclusi i token e qualsiasi dettaglio rimasto in chiaro. Verifica il testo protetto prima dell’invio.",
    "Detection runs on the device. The AI service sees what you send, including the tokens and any details left in plain text. Review the protected text before sending."
  ],
  [
    "vault",
    "vault;cifratura;crittografia;cifrati;encrypted;encryption;salvate le corrispondenze;where are mappings;conservati;memorizzati;dove salva;dove salva i token;salva i dati;where is it stored",
    "Le corrispondenze fra dati e token sono conservate nel vault locale. Per proteggerle Cloak utilizza AES-GCM con una chiave derivata dalla password del vault.",
    "The mappings between values and tokens are kept in the local vault. Cloak protects them using AES-GCM and a key derived from the vault password."
  ],
  [
    "secrets",
    "api key;api keys;chiave api;chiavi api;credenziali;credentials;password nel testo;password in un testo;password in a prompt;segreti",
    "Cloak cerca credenziali in formati riconoscibili o con etichette come «password». Controlla i risultati prima dell’invio. Per provarlo nella tua azienda usa esempi inventati.",
    "Cloak looks for recognisable credential formats and labels such as “password”. Review the result before sending and use invented values for a trial."
  ],
  [
    "accuracy",
    "precisione;affidabile;sicuro al;sempre;tutto;sfugge;sbaglia;errori;falsi positivi;false positive;false negative;accurate;misses;missed;everything;guarantee;100;sfuggire;non riconosce;non trova;non rileva;falso positivo;si sbaglia;si perde;can it miss;miss a name",
    "Il rilevamento propone corrispondenze da verificare. Un nome ambiguo può sfuggire o essere segnalato per errore. Prima di condividere controlla sia le selezioni sia il testo rimasto leggibile.",
    "Detection proposes matches for review. An ambiguous name can be missed or selected incorrectly. Check both the selections and the remaining readable text before sharing."
  ],
  [
    "control",
    "scegliere;selezionare;manuale;manualmente;decido;disattivare;escludere;choose;manually;exclude;turn off;controllo io;scelgo io;posso scegliere;cosa oscurare;cosa coprire;seleziono;posso decidere",
    "Puoi rivedere i campi individuati e decidere quali sostituire. Per esempio puoi mascherare l’IBAN ma lasciare visibile il riferimento alla fattura se serve al compito.",
    "Review the detected fields and choose what to replace. For example, mask the IBAN but keep an invoice reference visible if the task needs it."
  ],
  [
    "platform",
    "chatgpt;claude;gemini;copilot;perplexity;quali ai;quali chatbot;which ai;which tools;piattaforme;modelli;con quali strumenti",
    "L’estensione include funzioni dedicate a ChatGPT, Claude, Gemini, Copilot e Perplexity. Cloak prepara il contenuto che condividi con lo strumento che già usi.",
    "The extension includes dedicated handling for ChatGPT, Claude, Gemini, Copilot and Perplexity. Cloak prepares the content you share with the tool you already use."
  ],
  [
    "browser",
    "browser;chrome;edge;estensione;extension;firefox;safari",
    "Il pacchetto include un’estensione per Chrome ed Edge. Per installarla si seleziona la cartella Browser Extension dalla pagina delle estensioni. Per Safari o Firefox il team deve verificare la compatibilità.",
    "The package includes a Chrome and Edge extension. Select the Browser Extension folder from the extensions page to install it. Ask the team to confirm compatibility with Safari or Firefox."
  ],
  [
    "os",
    "windows;mac;macos;macbook;linux;iphone;android;telefono aziendale;ipad;smartphone;mobile;telefonino;cellulare;mac book",
    "Il pacchetto disponibile qui è per Windows. Se il team usa Mac, Linux o dispositivi mobili, indica sistema e browser nella richiesta così possiamo verificare la configurazione prima della proposta.",
    "This package is for Windows. If your team uses Mac, Linux or mobile devices, include the OS and browser in your enquiry so the team can check your setup."
  ],
  [
    "install",
    "installazione;installare;installo;install;setup;configurare;start using;iniziare;partire",
    "Su Windows estrai il pacchetto e avvia «Installa Cloak.bat». Per lavorare nel browser carica anche la cartella Browser Extension in Chrome o Edge.",
    "On Windows, extract the package and run “Installa Cloak.bat”. To work in the browser, load the Browser Extension folder in Chrome or Edge."
  ],
  [
    "offline",
    "offline;senza internet;senza connessione;internet connection;without internet;without a connection;serve internet",
    "Il rilevamento gira in locale. L’attivazione e le verifiche periodiche della licenza richiedono connessione. L’uso di un chatbot online richiede anche l’accesso a quel servizio.",
    "Detection runs locally. Activation and periodic licence checks require a connection. An online chatbot also needs access to its own service."
  ],
  [
    "files",
    "file;files;formati;documenti;documents;allegati;attachments;word;docx;excel;xlsx;powerpoint;pptx;csv;pdf;formats;un allegato;un documento;documento word;foglio di calcolo;spreadsheet",
    "Il pacchetto gestisce, tra gli altri, DOCX, XLSX, PPTX, PDF e file di testo come CSV. Puoi preparare una copia protetta e verificarla prima di condividerla. Hai in mente un formato preciso?",
    "The package handles DOCX, XLSX, PPTX, PDF and text files such as CSV. Prepare a protected copy and review it before sharing. Do you have a particular format in mind?"
  ],
  [
    "scan",
    "scanned pdf;pdf scansito;pdf scansionato;pdf scansionati;scansione;scansionati;scansioni;scanned;immagine;immagini;ocr;fotografia;screenshot",
    "Un PDF con testo selezionabile e una scansione fotografica sono casi diversi. Per un flusso con immagini o scansioni, chiedi una prova su un campione fittizio prima di contare sul rilevamento.",
    "A PDF with selectable text differs from a photographed page. For image or scan workflows, ask for a trial with a synthetic sample before relying on detection."
  ],
  [
    "legal",
    "avvocato;avvocati;legale;legali;contratti;contratto;notai;notaio;lawyer;law firm;contract;legal",
    "In uno studio legale puoi preparare il riassunto di una clausola sostituendo nomi e recapiti delle parti. Prima dell’invio controlla anche i fatti descritti nella clausola che potrebbero identificare il cliente.",
    "For a law firm, a useful workflow is summarising a clause with the parties’ names and contact details masked. Check the facts in the clause too, since they could identify the client."
  ],
  [
    "finance",
    "commercialista;commercialisti;contabile;contabilità;fatture;fattura;invoice;accounting;accountant;banking;finanza",
    "Per un sollecito di pagamento puoi sostituire intestatario, email e IBAN della fattura. L’AI può aiutarti a scrivere la mail usando i segnaposto. Puoi ripristinare in locale i valori presenti nella risposta.",
    "For a payment reminder, mask the invoice recipient, email and IBAN. The AI can draft the message with placeholders, and you can restore matching values locally in its reply."
  ],
  [
    "hr",
    "risorse umane;dipendenti;curriculum;candidati;recruiting;hr;resume;recruitment",
    "Un team HR può preparare la sintesi di un curriculum sostituendo nome e recapiti del candidato. Esperienze molto specifiche possono comunque renderlo riconoscibile, quindi rivedi il testo prima di condividerlo.",
    "An HR team can summarise a CV after masking the candidate’s name and contact details. Distinctive work history can still identify someone, so review the text before sharing."
  ],
  [
    "consult",
    "consulente;consulenza;consulting;consultant;report;verbale;meeting notes",
    "Per una sintesi di riunione puoi sostituire i riferimenti personali del cliente e lasciare leggibili attività e scadenze. Verifica anche i dettagli del progetto prima di chiedere all’AI di preparare il report.",
    "For a meeting summary, mask client identifiers while retaining actions and deadlines. Review project details before asking the AI to draft the report."
  ],
  [
    "pricing",
    "prezzo;prezzi;prezzario;pricing;price;prices;listino;costa;costi;costo;cost;costs;pagamento;pagare;preventivo;budget;tariffe;abbonamento;subscription;quote;quanto viene;quanto si spende;quanto pago;how much;economico;e gratis;gratuito;free;pricing plans;paghi;mensile;piani;piano;licenza costa",
    "Dopo una breve call sulle postazioni e sul lavoro del team ti inviamo una proposta scritta. Lascia la tua email aziendale in Get in Touch per concordare la call.",
    "After a short call about your team’s workstations and workflow, we send a written proposal. Leave your work email in Get in Touch to arrange it."
  ],
  [
    "seats",
    "postazioni;dispositivi;postazione;colleghi;utenti;licenze;seats;workstations;devices;users;piu pc;piu computer;tanti pc;multiutente;piu persone",
    "La licenza prevede un numero concordato di postazioni. Indicaci quanti dispositivi vorresti coinvolgere e se il primo test riguarda un singolo reparto o tutta l’azienda.",
    "The licence covers an agreed number of workstations. Tell us how many devices you have in mind and whether the initial trial is for a department or the whole company."
  ],
  [
    "contact",
    "parlare;contatto;contattare;contattarvi;scrivervi;appuntamento;call;contatti;get in touch;contact;sales;human;operatore;persona reale;prenotare;book a meeting;comprarlo;acquistare;chiamata;ti contatto;un umano;parlo con qualcuno;richiamate;get a quote",
    "Lascia nome ed email aziendale nel modulo Get in Touch. Se aggiungi il tuo caso d’uso, il team può preparare la call su quello che vuoi verificare e inviarti la proposta in seguito.",
    "Leave your name and work email in Get in Touch. Add your use case so the team can prepare the call around what you want to check and follow up with a proposal."
  ],
  [
    "demo",
    "demo;provarlo;provare;prova;try;trial;testarlo;testare;test it;prima di acquistare;vedere come;can i try;try before;demo gratuita",
    "In Tecnologia trovi un esempio prima e dopo la protezione. Per valutare Cloak su un vostro documento, descrivici il flusso nel modulo di contatto.",
    "Technology shows a prompt before and after protection. To evaluate a workflow with your own documents, describe it in the contact form."
  ],
  [
    "compliance",
    "gdpr;compliance;conforme;conformita;certificazioni;certificato;iso 27001;soc 2;dpa;regolamento",
    "Cloak può aiutare a ridurre i dati personali inclusi nei prompt. Per documentazione, certificazioni o requisiti della tua organizzazione, indica lo standard nel modulo così il team può verificarlo prima della call.",
    "Cloak can help reduce the personal data included in prompts. For documentation, certifications or your organisation’s requirements, name the standard in the form so the team can check it before the call."
  ],
  [
    "difference",
    "differenza;differenze;diverso;vpn;incognito;antivirus;chatgpt enterprise;different;difference;replace chatgpt;sostituisce;sei una ai;e un ai;is it an ai;is cloak ai",
    "Cloak interviene sul contenuto prima della condivisione. Puoi continuare a usare il tuo chatbot per scrivere o analizzare, scegliendo nel frattempo quali valori sostituire con token.",
    "Cloak acts on the content before sharing. You can keep using your chatbot for writing or analysis while choosing which values to replace with tokens."
  ],
  [
    "integration",
    "integrazione;integrazioni;api;erp;crm;sap;sharepoint;onedrive;google drive;integration;integrations;connectors;connettori",
    "Per verificare un’integrazione occorre sapere da dove parte il documento e dove vuoi inviarlo. Indicaci il sistema e il passaggio da automatizzare. Possiamo verificarli durante la call.",
    "To check an integration, the team needs to know where the document starts and where it needs to go. Name the system and step you want to automate so we can verify it on the call."
  ],
  [
    "speed",
    "veloce;lento;velocita;prestazioni;performance;latency;fast;quanto tempo;how long",
    "Il tempo dipende dal dispositivo e dalla quantità di testo o dalla complessità del file. Per stimarlo sul vostro flusso, prova un documento fittizio simile per formato e dimensioni.",
    "Processing time depends on the device, text length and file complexity. For a realistic estimate, test a synthetic sample similar in size and format to your documents."
  ],
  [
    "support",
    "assistenza;supporto;support;gia cliente;existing customer",
    "Se hai già Cloak, nell’Area Supporto puoi usare il codice cliente. Se stai ancora valutando il prodotto puoi scrivere al team da Get in Touch senza un codice.",
    "If you already have Cloak, use your customer code in the Support area. If you are evaluating it, you can contact the team through Get in Touch without a code."
  ]
];
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const index = topics.map(([id, phrases, it, en]) => ({
    id, phrases: phrases.split(';').map(normalize), it, en
  }));
  const vocabulary = [...new Set(index.flatMap(topic => topic.phrases.flatMap(phrase => phrase.split(' '))))];
  function near(a,b) {
    if (Math.abs(a.length-b.length)>1 || a[0]!==b[0]) return false;
    let i=0; while(i<a.length && a[i]===b[i]) i++;
    if(a.length===b.length) return a.slice(i+1)===b.slice(i+1) || (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
    return a.length>b.length ? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1);
  }
  function rank(text) {
    const words = normalize(text).split(' ').map(w => {
      if(w.length<5 || vocabulary.includes(w)) return w;
      const candidates=vocabulary.filter(v=>v.length>=5 && near(w,v));
      return candidates.length===1 ? candidates[0] : w;
    });
    const padded=' '+words.join(' ')+' ';
    return index.map(topic=>{
      const hits=topic.phrases.filter(phrase=>padded.includes(' '+phrase+' '));
      const strength=Math.max(0,...hits.map(p=>p.split(' ').length));
      return {topic,score:strength*4+Math.min(3,hits.length)};
    }).filter(item=>item.score).sort((a,b)=>b.score-a.score);
  }
  let last='', sector='';
  let italian=document.documentElement.lang==='it';
  document.addEventListener('cloak-language',()=>{italian=document.documentElement.lang==='it';});
  const say=(it,en)=>italian?it:en;
  const links={demo:'technology',files:'technology',tokens:'technology',restore:'technology',intro:'technology',pricing:'contact',contact:'contact',integration:'contact',compliance:'contact',seats:'contact',os:'contact',support:'support'};
  const examples={
    legal:['«Il cliente Mario Rossi chiede la revisione della clausola» diventa «Il cliente [NAME_01] chiede la revisione della clausola». Puoi chiedere una sintesi mantenendo il riferimento alla stessa parte.','“Client Mario Rossi requests a clause review” becomes “Client [NAME_01] requests a clause review”. You can request a summary while keeping the reference to the same party.'],
    hr:['«Convoca Sara Bianchi per il secondo colloquio» può diventare «Convoca [NAME_01] per il secondo colloquio». Rivedi poi la bozza con il nome ripristinato in locale.','“Invite Sara Bianchi to a second interview” can become “Invite [NAME_01] to a second interview”. Review the draft locally with the name restored.'],
    consult:['«Mario Rossi consegnerà il report venerdì» può diventare «[NAME_01] consegnerà il report venerdì». Il compito e la scadenza restano leggibili.','“Mario Rossi will deliver the report on Friday” can become “[NAME_01] will deliver the report on Friday”. The action and deadline remain readable.'],
    finance:['Per un sollecito, «Scrivi a Mario Rossi per la fattura 42» può diventare «Scrivi a [NAME_01] per la fattura 42». Controlli tu se lasciare visibile il numero della fattura.','For a payment reminder, “Write to Mario Rossi about invoice 42” can become “Write to [NAME_01] about invoice 42”. You decide whether to keep the invoice reference visible.']
  };
  function respond(raw) {
    const q=normalize(raw);
    const itWords=/\b(come|chi|che|per|con|quanto|costa|una|sono|si|il|lo|la|le|mi|ma|anche|invece|puo|posso|quindi|perche|dove|esempio|quali|ciao|grazie|salve|esempi|dati|prezzo|avvocato|commercialista|funziona|meglio|cosa|cos|vorrei|fatture|quindi)\b/g;
    const enWords=/\b(what|why|how|is|it|does|do|who|which|the|with|can|my|i|about|example|thanks|hello|price|and|where|show|meant|works|work|cost)\b/g;
    const itCount=(q.match(itWords)||[]).length, enCount=(q.match(enWords)||[]).length;
    if(itCount!==enCount) italian=itCount>enCount;
    else if (/\b(fattura|prezzi|preventivo|scansioni|postazioni|crittografia|installazione|vantaggi|sicurezza|gratuito|buongiorno|funzionamento|legale|costi|contatti|azienda|assistenza)\b/.test(q)) italian=true;
    else if (/\b(pricing|support|offline mode|seats|examples|benefits|workstations|good morning)\b/.test(q)) italian=false;
    if(/^(ciao|salve|buongiorno|hello|hi|hey|buonasera)$/.test(q)) return [[say('Ciao! Che lavoro vorresti fare con Cloak? Posso aiutarti a capire cosa vedrebbe l’AI in un caso concreto.','Hello! What would you like to do with Cloak? I can walk you through what the AI would see in a real workflow.')]];
    if(/^(ok |perfetto |great )?(grazie|thanks|thank you)/.test(q)) return [[say('Prego! Se vuoi vedere i passaggi, puoi aprire Tecnologia.','You’re welcome. Open Technology to see the steps.'),'technology']];
    if (last && /^(spiegami meglio|tell me more|in che senso|more details)$/.test(q)) {
      if (['pricing','seats','contact'].includes(last)) return [[say('Nel modulo indica quante persone userebbero Cloak e quali documenti trattano. La proposta arriva dopo il confronto con il team.', 'Include your team size and document types in the form. A proposal follows the conversation with the team.'),'contact']];
      if (['privacy','vault','restore','tokens'].includes(last)) return [[say('Se invii «Scrivi a [NAME_01]», il chatbot vede il token. Sul tuo PC la corrispondenza permette di rileggere la risposta con il nome, se il chatbot mantiene quel token.', 'If you send “Write to [NAME_01]”, the chatbot sees the token. The mapping on your PC lets you read the reply with the name if the chatbot preserves that token.'),'technology']];
      return [[say(...(examples[sector]||examples.finance)),'technology']];
    }
    const replies=[], seen=new Set();
    for(const part of raw.split(/[?;]+|\s+(?:e poi|and also|(?=e quanto)|(?=and how much))\s+/i).filter(s=>s.trim())) {
      const terms=normalize(part);
      const candidates=rank(part);
      const specific=candidates.find(x=>Object.hasOwn(examples,x.topic.id));
      if(specific) sector=specific.topic.id;
      if(/\b(esempio|esempi|example|examples|in pratica|fammi vedere|show me)\b/.test(terms)) {
        const pair=examples[sector]||examples.finance;
        replies.push([say(...pair),'technology']); continue;
      }
      // In “how does the vault work?”, the named feature is the subject.
      const first=candidates[0]?.topic;
      const topic=first?.id==='intro' && candidates.length>1 ? candidates[1].topic : first;
      if(topic) {
        if(seen.has(topic.id)) continue;
        seen.add(topic.id); last=topic.id;
        replies.push([italian?topic.it:topic.en,links[topic.id]]);
        // A short compound question may contain two independent requests.
        if(/\b(e|and)\b/.test(terms)) {
          const second=candidates.slice(1).find(x=>['pricing','offline','files','os','restore','seats','install','privacy'].includes(x.topic.id) && !seen.has(x.topic.id));
          if(second){seen.add(second.topic.id);replies.push([italian?second.topic.it:second.topic.en,links[second.topic.id]]);}
        }
      } else if(last && /^(e quindi|e poi|poi|in che senso|spiegami meglio|tell me more|what next|and then|more details)$/.test(terms)) {
        if(['pricing','contact','seats'].includes(last)) replies.push([say('Nel modulo puoi indicare quante persone userebbero Cloak e su quali documenti. Useremo queste informazioni per preparare la call e la proposta.','Include your team size and document types in the form. We’ll use these details to prepare the call and proposal.'),'contact']);
        else replies.push([say(...(examples[sector]||examples.finance)),'technology']);
      } else replies.push([say('Mi aiuti a inquadrare la domanda? Puoi indicarmi il documento che usi, il dato che vuoi nascondere o lo strumento con cui lavori. Per una verifica specifica puoi anche scriverci.','Could you narrow that down? Tell me the document you use, the field you want to hide or the tool you work with. You can also ask the team to check a specific requirement.'),'contact']);
    }
    return replies;
  }
  function openPanel(open) {
    panel.hidden = !open;
    launcher.hidden = open;
    launcher.setAttribute('aria-expanded', String(open));
    (open ? input : launcher).focus({preventScroll:true});
  }
  function message(text, user, target) {
    const row = document.createElement('p');
    row.textContent = text;
    if (user) row.className = 'visitor';
    if (target) {
      const link = document.createElement('a');
      link.href = '#' + target;
      link.textContent = tx(target)+' →';
      link.onclick = () => openPanel(false);
      row.append(link);
    }
    log.append(row);
    log.scrollTop = log.scrollHeight;
  }
  function ask(raw) {
    const question = raw.trim();
    if (!question) return;
    message(question, true);
    if (!['en','it'].includes(document.documentElement.lang)) {
      const terms=normalize(question);
      const subjects=[
        ['contactBody','contact',/prix|tarif|cout|coute|precio|cuesta|cuanto|kost|preis|angebot|devis|presupuesto|contact|appel|llamada|gesprach/],
        ['financeBody','solutions',/comptab|factur|contab|rechnung|buchhalt/],
        ['legalBody','solutions',/jurid|avocat|abogad|contrat|vertrag|kanzlei|anwalt/],
        ['hrBody','solutions',/candidat|humain|humanos|bewerb|personalwesen/],
        ['consultBody','solutions',/conseil|consultor|beratung|reunion|protokoll/],
        ['restoreBody','technology',/restaur|retabl|wiederher|tresor|coffre|boveda|chiffr|cifrad|verschluss/],
        ['formatsBody','technology',/fichier|archivo|datei|navigat|navegad|browser|pdf|excel|word|windows|mac|chrome|edge|scan|chatgpt|copilot|gemini|claude/],
        ['detectBody','technology',/detect|erkenn|sensibl|iban|nom|nombre|namen|campo|champ|feld/],
        ['protectBody','technology',/partag|compart|teil|masqu|ocult|maskier|token|jeton|platzhalter/],
        ['techIntro','technology',/fonction|funcion|funktion|cloak|produit|producto|produkt|comment|como|wie/],
        ['customerHint','support',/support|aide|ayuda|hilfe/]
      ];
      const match=subjects.find(([, ,pattern])=>pattern.test(terms));
      message(tx(match?match[0]:'fallback'),false,match?match[1]:'contact');
      input.value='';return;
    }
    for (const [answer,target] of respond(question)) message(answer, false, target);
    const options = {
      pricing: ['Quante postazioni?', 'Come prenoto la call?', 'Number of seats?', 'How do I book a call?'],
      files: ['E le scansioni?', 'Cosa vede l’AI?', 'What about scans?', 'What does ChatGPT see?'],
      privacy: ['Come funziona il vault?', 'E il ripristino?', 'How does the vault work?', 'How does restore work?']
    };
    const choices = options[last] || ['Fammi un esempio', 'Quali dati rileva?', 'Show me an example', 'What data does it detect?'];
    const prompts = byId('prompts');
    prompts.replaceChildren();
    for (const label of choices.slice(italian ? 0 : 2, italian ? 2 : 4)) {
      const button = document.createElement('button');
      button.textContent = label;
      prompts.append(button);
    }
    input.value = '';
  }
  launcher.onclick = () => openPanel(true);
  byId('dismiss').onclick = () => openPanel(false);
  panel.onkeydown = event => { if (event.key === 'Escape') openPanel(false); };
  byId('prompts').onclick = event => { if (event.target.matches('button')) ask(event.target.textContent); };
  form.onsubmit = event => { event.preventDefault(); ask(input.value); };
})();
