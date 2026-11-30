"use client";

import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";

type LayoutItem = { id: string; name: string; src: string; pageId: number; x: number; y: number; w: number; h: number; brightness?: number; contrast?: number; sharpness?: number; rotation?: number; originalSrc?: string };
type RegionStart = { itemId: string; startX: number; startY: number };
type LayoutPage = { id: number; label: string };
type PagePreset = "A4" | "A3" | "A5" | "Legal" | "Custom";
const PRESETS: Record<Exclude<PagePreset, "Custom">, { w: number; h: number }> = {
  A4: { w: 210, h: 297 }, A3: { w: 297, h: 420 }, A5: { w: 148, h: 210 }, Legal: { w: 216, h: 356 },
};
const uid = () => "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
let pdfJsPromise: Promise<any> | null = null;
async function loadPdfJs(): Promise<any> {
  if (typeof window === "undefined") throw new Error("PDF browser engine unavailable.");
  if (!pdfJsPromise) {
    pdfJsPromise = import("pdfjs-dist/legacy/build/pdf.mjs")
      .then((pdfjs: any) => {
        // Use the worker shipped with the installed package instead of relying on
        // a third-party CDN script, which can be blocked or unavailable on CSC PCs.
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();
        return pdfjs;
      })
      .catch((error: unknown) => {
        pdfJsPromise = null; // allow retry after a transient chunk/load failure
        throw new Error(
          "PDF engine load नहीं हो सका। Page refresh करके फिर कोशिश करें। " +
          (error instanceof Error ? error.message : "")
        );
      });
  }
  return pdfJsPromise;
}

export default function PrintEditorPage() {
  const [items, setItems] = useState<LayoutItem[]>([]);
  const [pages, setPages] = useState<LayoutPage[]>([{ id: 1, label: "Page 1" }]);
  const [activePage, setActivePage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<"manual" | "grid" | "photo">("manual");
  const [preset, setPreset] = useState<PagePreset>("A4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [zoomMode, setZoomMode] = useState<"fit-page" | "fit-width" | "custom">("fit-page");
  const [zoomPercent, setZoomPercent] = useState(100);
  const [customW, setCustomW] = useState("210");
  const [customH, setCustomH] = useState("297");
  const [photoCopies, setPhotoCopies] = useState("8");
  const [photoWidthMm, setPhotoWidthMm] = useState("35");
  const [photoHeightMm, setPhotoHeightMm] = useState("45");
  const [pageMargins, setPageMargins] = useState({ top: "5", right: "5", bottom: "5", left: "5" });
  const [marginPreset, setMarginPreset] = useState("narrow");
  const [clipboardItem, setClipboardItem] = useState<LayoutItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editHistory, setEditHistory] = useState<LayoutItem[][]>([]);
  const [redoHistory, setRedoHistory] = useState<LayoutItem[][]>([]);
  const [cropRect, setCropRect] = useState({ left: "0", top: "0", width: "100", height: "100" });
  const [cropRatio, setCropRatio] = useState("free");
  const [resizeState, setResizeState] = useState<{id:string; handle:string; startX:number; startY:number; startW:number; startH:number; startItemX:number; startItemY:number} | null>(null);
  const [status, setStatus] = useState("एक या कई image/PDF चुनें। PDF के pages को preview करके layout में जोड़ें।");
  const [assistantCommand, setAssistantCommand] = useState("");
  const [regionMode, setRegionMode] = useState(false);
  const [lassoMode, setLassoMode] = useState(false);
  const [lassoPoints, setLassoPoints] = useState<{x:number;y:number}[]>([]);
  const lassoPointsRef = useRef<{x:number;y:number}[]>([]);
  const [cropMode, setCropMode] = useState(false);
  const [regionStart, setRegionStart] = useState<RegionStart | null>(null);
  const [busy, setBusy] = useState(false);
  const [maxFileSizeKb, setMaxFileSizeKb] = useState("0");
  const [customFileSizeKb, setCustomFileSizeKb] = useState("100");
  const [exportDpi, setExportDpi] = useState("300");
  const [customDpi, setCustomDpi] = useState("300");
  const [dimensionUnit, setDimensionUnit] = useState<"px" | "cm" | "mm">("mm");
  const [passwordPrompt, setPasswordPrompt] = useState<{fileName:string; incorrect:boolean} | null>(null);
  const [pdfPassword, setPdfPassword] = useState("");
  const [restrictedPdfPreview, setRestrictedPdfPreview] = useState<{fileName:string; pages:string[]; reason:string} | null>(null);
  const [restrictedPreviewPage, setRestrictedPreviewPage] = useState(0);
  const [restrictedPreviewBrightness, setRestrictedPreviewBrightness] = useState(100);
  const [restrictedCrop, setRestrictedCrop] = useState({ left: "0", top: "0", width: "100", height: "100" });
  const passwordResolverRef = useRef<((value: string | null) => void) | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const urlsRef = useRef<string[]>([]);
  const selected = useMemo(() => items.find(i => i.id === selectedId) || null, [items, selectedId]);
  const basePageSize = preset === "Custom" ? { w: Math.max(20, Number(customW) || 210), h: Math.max(20, Number(customH) || 297) } : PRESETS[preset];
  const pageSize = orientation === "landscape" ? { w: basePageSize.h, h: basePageSize.w } : basePageSize;
  const pageItems = items.filter(i => i.pageId === activePage);

  useEffect(() => () => urlsRef.current.forEach(url => URL.revokeObjectURL(url)), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing) return;
      const command = event.ctrlKey || event.metaKey;
      if (command && event.key.toLowerCase() === "z") { event.preventDefault(); if (event.shiftKey) redoEdit(); else undoEdit(); return; }
      if (command && event.key.toLowerCase() === "y") { event.preventDefault(); redoEdit(); return; }
      if (command && (event.key === "+" || event.key === "=" || event.key === "-")) { event.preventDefault(); setZoomMode("custom"); setZoomPercent(value => Math.max(40, Math.min(180, value + (event.key === "-" ? -10 : 10)))); return; }
      if (command && event.key === "0") { event.preventDefault(); setZoomMode("fit-page"); return; }
      // Delete/Backspace removes the selected photo(s), but never while typing in a field.
      if (!command && (event.key === "Delete" || event.key === "Backspace")) {
        const idsToDelete = selectedIds.length ? selectedIds : selected ? [selected.id] : [];
        if (idsToDelete.length) {
          event.preventDefault();
          setItems(old => old.filter(item => !idsToDelete.includes(item.id)));
          setSelectedId(null);
          setSelectedIds([]);
          setStatus(idsToDelete.length === 1 ? "Selected photo delete कर दी गई।" : idsToDelete.length + " selected photos delete कर दी गईं।");
          return;
        }
      }
      if (command && event.key.toLowerCase() === "a") {
        event.preventDefault(); setSelectedIds(pageItems.map(i => i.id)); setStatus("इस page की सभी photos select हुईं। Resize fields केवल active photo को बदलते हैं।"); return;
      }
      if (command && event.key.toLowerCase() === "c" && selected) {
        event.preventDefault(); setClipboardItem({ ...selected }); setStatus("Selected photo copied. Press Ctrl+V to paste."); return;
      }
      if (command && event.key.toLowerCase() === "x" && selected) {
        event.preventDefault(); setClipboardItem({ ...selected }); setItems(old => old.filter(i => i.id !== selected.id)); setSelectedId(null); setSelectedIds(old => old.filter(id => id !== selected.id)); setStatus("Selected photo cut. Press Ctrl+V to paste."); return;
      }
      if (command && event.key.toLowerCase() === "v" && clipboardItem) {
        event.preventDefault();
        const copy = { ...clipboardItem, id: uid(), name: clipboardItem.name + " copy", pageId: activePage, x: Math.min(794 - clipboardItem.w, clipboardItem.x + 24), y: Math.min(1123 - clipboardItem.h, clipboardItem.y + 24) };
        setItems(old => [...old, copy]); setSelectedId(copy.id); setSelectedIds([copy.id]); setStatus("Photo pasted on the current page."); return;
      }
      if (!command && selected && ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.key)) {
        event.preventDefault(); const step=event.shiftKey?5:1;
        const key=event.key==="ArrowLeft"?"x":event.key==="ArrowRight"?"x":event.key==="ArrowUp"?"y":"y";
        const delta=event.key==="ArrowLeft"||event.key==="ArrowUp"?-step:step;
        updateSelected(key,String(selected[key]+delta));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected, clipboardItem, activePage, pageItems, editHistory, redoHistory]);

  const addImage = async (file: File, pageId = activePage) => {
    if (!file.type.startsWith("image/")) return;
    const src = URL.createObjectURL(file); urlsRef.current.push(src);
    const image = new Image();
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error(file.name + " image load नहीं हुई।")); image.src = src; });
    const ratio = Math.min(340 / image.naturalWidth, 250 / image.naturalHeight, 1);
    const w = Math.max(24, image.naturalWidth * ratio), h = Math.max(24, image.naturalHeight * ratio);
    setItems(old => [...old, { id: uid(), name: file.name, src, pageId, x: Math.max(0, (794 - w) / 2), y: Math.max(0, (1123 - h) / 2), w, h }]);
  };

  const addFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    const invalid = files.filter(f => !f.type.startsWith("image/") && f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf"));
    const tooLarge = files.filter(f => f.size > 30 * 1024 * 1024);
    if (invalid.length || tooLarge.length) { setStatus("केवल images/PDF स्वीकार हैं; हर file की सीमा 30 MB है। गलत या बड़ी files छोड़ दी गई हैं।"); }
    setBusy(true);
    let added = 0;
    const skippedReasons: string[] = [];
    try {
      for (const file of files) {
        if (invalid.includes(file) || tooLarge.includes(file)) continue;
        if (file.type.startsWith("image/")) { await addImage(file); added++; continue; }
        const pdfjs = await loadPdfJs();
        const bytes = await file.arrayBuffer();
        // Ask for a password only after the complete file has been read.
        const loadingTask = pdfjs.getDocument({ data: bytes });
        let passwordCancelled = false;
        loadingTask.onPassword = (updatePassword: (password: string) => void, reason: number) => {
          setPdfPassword("");
          setPasswordPrompt({ fileName: file.name, incorrect: reason === 2 });
          setStatus(reason === 2
            ? file.name + " — password incorrect. Please try again."
            : file.name + " — enter the password to unlock this PDF.");
          passwordResolverRef.current = (entered: string | null) => {
            passwordResolverRef.current = null;
            setPasswordPrompt(null);
            if (entered === null) {
              passwordCancelled = true;
              setStatus(file.name + " — PDF import cancelled.");
              void loadingTask.destroy();
              return;
            }
            setStatus(file.name + " — password submitted. Unlocking PDF…");
            updatePassword(entered);
          };
        };
        let pdf: any;
        try {
          pdf = await loadingTask.promise;
          setStatus(file.name + " — password accepted. Preparing PDF pages…");
        }
        catch (pdfError) {
          if (passwordCancelled) {
            skippedReasons.push(file.name + " हटाई गई — password नहीं दिया गया, इसलिए कोई page या खाली column नहीं जोड़ा गया.");
            continue;
          }
          throw pdfError;
        }
        setStatus(file.name + " — checking PDF permissions…");
        let permissions: unknown = null;
        let permissionReadError: string | null = null;
        try {
          permissions = await pdf.getPermissions();
        } catch (permissionError) {
          permissionReadError = permissionError instanceof Error ? permissionError.message : String(permissionError);
        }
        const permissionFlags = pdfjs.PermissionFlag;
        // PDF.js normally returns PermissionFlag[] or null. Treat any unexpected
        // shape (or a failed permission read) as restricted, never as unrestricted.
        const permissionMetadataUnknown = permissionReadError !== null || (permissions !== null && !Array.isArray(permissions));
        const permissionList: number[] | null = permissionMetadataUnknown ? [] : Array.isArray(permissions) ? permissions : null;
        const canPrint = !permissionMetadataUnknown && (!permissionList || permissionList.includes(permissionFlags.PRINT));
        const canCopy = !permissionMetadataUnknown && (!permissionList || permissionList.includes(permissionFlags.COPY));
        if (permissionMetadataUnknown || (permissionList && (!canPrint || !canCopy))) {
          const restricted = permissionMetadataUnknown
            ? "permission metadata could not be verified"
            : [!canPrint ? "printing" : "", !canCopy ? "copying/editing" : ""].filter(Boolean).join(" and ");
          const reason = file.name + " — opened in view-only mode because " + restricted + (permissionReadError ? " (" + permissionReadError + ")." : ".");
          const previewPages: string[] = [];
          for (let n = 1; n <= pdf.numPages; n++) {
            setStatus(file.name + " — preparing view-only preview, page " + n + " of " + pdf.numPages + "…");
            const page = await pdf.getPage(n);
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("PDF preview canvas उपलब्ध नहीं है।");
            await page.render({ canvasContext: ctx, viewport }).promise;
            previewPages.push(canvas.toDataURL("image/png"));
            canvas.width = 0;
            canvas.height = 0;
          }
          setRestrictedPdfPreview({ fileName: file.name, pages: previewPages, reason });
          skippedReasons.push(reason + " Editing, export and print are disabled for this document.");
          continue;
        }
        const highQualityPrint = !permissionList || permissionList.includes(permissionFlags.PRINT_HIGH_QUALITY);
        for (let n = 1; n <= pdf.numPages; n++) {
          setStatus(file.name + " — rendering page " + n + " of " + pdf.numPages + "…");
          const page = await pdf.getPage(n), viewport = page.getViewport({ scale: highQualityPrint ? 2.5 : 1.5 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("PDF canvas उपलब्ध नहीं है।");
          await page.render({ canvasContext: ctx, viewport }).promise;
          const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("PDF page render failed")), "image/png"));
          const pageFile = new File([blob], file.name.replace(/\.pdf$/i, "") + "-page-" + n + ".png", { type: "image/png" });
          await addImage(pageFile); added++;
        }
      }
      if (added > 0) {
        const skippedNote = skippedReasons.length ? " " + skippedReasons.join(" ") : "";
        setStatus(added + " image/PDF page(s) layout में जोड़ दिए गए। अब page assignment और layout mode चुनें।" + skippedNote);
      } else if (skippedReasons.length) {
        setStatus(skippedReasons.join(" "));
      } else {
        setStatus("कोई image/PDF page import नहीं हुआ। File type और PDF contents जाँचें।");
      }
    } catch (error) {
      setPasswordPrompt(null);
      passwordResolverRef.current = null;
      const e = error as { name?: string; message?: string; code?: number };
      if (e.name === "PasswordException" || e.code === 1 || e.code === 2) {
        setStatus(e.code === 2
          ? "PDF password गलत है। सही password डालें और Unlock PDF फिर दबाएँ।"
          : "इस PDF को खोलने के लिए password आवश्यक है।");
      } else if (e.name === "InvalidPDFException") {
        setStatus("यह PDF file damaged या invalid है। Original file को दोबारा download करके कोशिश करें।");
      } else if (e.name === "MissingPDFException") {
        setStatus("PDF file नहीं मिली। कृपया file दोबारा चुनें।");
      } else if (e.name === "UnexpectedResponseException") {
        setStatus("PDF data load नहीं हो सका। File की integrity जाँचें और फिर कोशिश करें।");
      } else {
        setStatus("PDF खोलने में समस्या: " + (e.message || "अज्ञात त्रुटि"));
      }
    } finally { setBusy(false); }
  };

  const applyRestrictedPreviewCrop = async () => {
    if (!restrictedPdfPreview) return;
    const left = Math.max(0, Math.min(99, Number(restrictedCrop.left) || 0));
    const top = Math.max(0, Math.min(99, Number(restrictedCrop.top) || 0));
    const width = Math.max(1, Math.min(100 - left, Number(restrictedCrop.width) || 100));
    const height = Math.max(1, Math.min(100 - top, Number(restrictedCrop.height) || 100));
    if (width >= 99.5 && height >= 99.5 && left === 0 && top === 0) {
      setStatus("Crop लागू करने के लिए page का छोटा हिस्सा चुनें।");
      return;
    }
    try {
      const image = new Image();
      image.src = restrictedPdfPreview.pages[restrictedPreviewPage];
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("PDF preview page crop के लिए load नहीं हुई।"));
      });
      const sx = Math.round(image.naturalWidth * left / 100);
      const sy = Math.round(image.naturalHeight * top / 100);
      const sw = Math.max(1, Math.round(image.naturalWidth * width / 100));
      const sh = Math.max(1, Math.round(image.naturalHeight * height / 100));
      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Crop canvas उपलब्ध नहीं है।");
      context.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
      const croppedPage = canvas.toDataURL("image/png");
      setRestrictedPdfPreview(current => current ? {
        ...current,
        pages: current.pages.map((page, index) => index === restrictedPreviewPage ? croppedPage : page)
      } : current);
      setRestrictedCrop({ left: "0", top: "0", width: "100", height: "100" });
      setStatus("Preview page crop हो गया। Original PDF सुरक्षित है; restricted document में export/print उपलब्ध नहीं है।");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Preview crop लागू नहीं हो सका।");
    }
  };

  const submitPdfPassword = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pdfPassword.length === 0) { setStatus("PDF password दर्ज करें।"); return; }
    const resolvePassword = passwordResolverRef.current;
    if (!resolvePassword) {
      setPasswordPrompt(null);
      setPdfPassword("");
      setStatus("PDF password session expired. Please upload the PDF again.");
      return;
    }
    resolvePassword(pdfPassword);
    setPdfPassword("");
  };
  const cancelPdfPassword = () => { passwordResolverRef.current?.(null); setPdfPassword(""); };

  const addPage = () => {
    const id = Math.max(0, ...pages.map(p => p.id)) + 1;
    setPages(old => [...old, { id, label: "Page " + id }]); setActivePage(id);
    setStatus("नया blank page जोड़ा गया।");
  };
  const moveToPage = (id: string, pageId: number) => setItems(old => old.map(i => i.id === id ? { ...i, pageId } : i));
  const deleteItem = () => {
    if (!selected) return;
    setItems(old => old.filter(i => i.id !== selected.id)); setSelectedId(null);
  };
  const updateSelected = (key: "x" | "y" | "w" | "h", value: string) => {
    if (!selected || value.trim() === "") return;
    const n = Number(value); if (!Number.isFinite(n)) return;
    setItems(old => old.map(i => i.id === selected.id ? { ...i, [key]: Math.max(key === "w" || key === "h" ? 12 : 0, n) } : i));
  };
  const saveEditSnapshot = () => { setEditHistory(old => [...old.slice(-19), items.map(item => ({ ...item }))]); setRedoHistory([]); };

  const cropSelected = async () => {
    if (!selected) return;
    const left = Math.max(0, Math.min(99, Number(cropRect.left) || 0));
    const top = Math.max(0, Math.min(99, Number(cropRect.top) || 0));
    const width = Math.max(1, Math.min(100 - left, Number(cropRect.width) || 100));
    const height = Math.max(1, Math.min(100 - top, Number(cropRect.height) || 100));
    const image = new Image();
    image.src = selected.src;
    try {
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Image crop के लिए load नहीं हुई।")); });
      const sx = Math.round(image.naturalWidth * left / 100), sy = Math.round(image.naturalHeight * top / 100);
      const sw = Math.max(1, Math.round(image.naturalWidth * width / 100)), sh = Math.max(1, Math.round(image.naturalHeight * height / 100));
      const canvas = document.createElement("canvas"); canvas.width = sw; canvas.height = sh;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Crop canvas उपलब्ध नहीं है।");
      ctx.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Crop image save नहीं हो सकी।")), "image/png"));
      const src = URL.createObjectURL(blob); urlsRef.current.push(src);
      saveEditSnapshot();
      setItems(old => old.map(item => item.id === selected.id ? { ...item, src, originalSrc: item.originalSrc || item.src, w: item.w * width / 100, h: item.h * height / 100, rotation: 0 } : item));
      setCropRect({ left: "0", top: "0", width: "100", height: "100" });
      setStatus("Crop लागू हो गया। Original file अलग रहती है; layout में cropped copy इस्तेमाल होगी।");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Crop लागू नहीं हो सका।"); }
  };

  const extractSelectedRegion = async () => {
    if (!selected) return;
    const left = Math.max(0, Math.min(99, Number(cropRect.left) || 0));
    const top = Math.max(0, Math.min(99, Number(cropRect.top) || 0));
    const width = Math.max(1, Math.min(100 - left, Number(cropRect.width) || 100));
    const height = Math.max(1, Math.min(100 - top, Number(cropRect.height) || 100));
    if (width >= 99.5 && height >= 99.5) { setStatus("पहले PDF page/photo के अंदर छोटा region drag करके select करें।"); return; }
    const image = new Image(); image.src = selected.src;
    try {
      await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Selected page load नहीं हुई।"));});
      const sx=Math.round(image.naturalWidth*left/100), sy=Math.round(image.naturalHeight*top/100);
      const sw=Math.max(1,Math.round(image.naturalWidth*width/100)), sh=Math.max(1,Math.round(image.naturalHeight*height/100));
      const canvas=document.createElement("canvas");canvas.width=sw;canvas.height=sh;
      const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Region processor उपलब्ध नहीं है।");
      ctx.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Region export नहीं हो सका।")),"image/png"));
      const src=URL.createObjectURL(blob);urlsRef.current.push(src);
      const region:LayoutItem={id:uid(),name:selected.name+" · selected region",src,pageId:selected.pageId,x:selected.x+selected.w*left/100,y:selected.y+selected.h*top/100,w:selected.w*width/100,h:selected.h*height/100,brightness:100,contrast:100,sharpness:0};
      setItems(old=>[...old,region]);setSelectedId(region.id);setSelectedIds([region.id]);
      setCropRect({left:"0",top:"0",width:"100",height:"100"});
      setStatus("चुना हुआ हिस्सा अलग editable layer बन गया है। अब brightness, contrast और sharpness केवल इसी हिस्से पर लागू होंगे; बाकी page और original file सुरक्षित हैं।");
    } catch(error) { setStatus(error instanceof Error?error.message:"Region extract नहीं हो सका।"); }
  };

  const extractLassoRegion = async () => {
    if (!selected) return;
    const points = lassoPointsRef.current;
    if (points.length < 3) { setStatus("Lasso selection के लिए कम-से-कम 3 points बनाएं।"); return; }
    const image = new Image(); image.src = selected.src;
    try {
      await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Selected photo load नहीं हुई।"));});
      const polygon = points.map(p=>({x:Math.max(0,Math.min(image.naturalWidth,(p.x-selected.x)/selected.w*image.naturalWidth)),y:Math.max(0,Math.min(image.naturalHeight,(p.y-selected.y)/selected.h*image.naturalHeight))}));
      const minX=Math.max(0,Math.floor(Math.min(...polygon.map(p=>p.x)))), minY=Math.max(0,Math.floor(Math.min(...polygon.map(p=>p.y))));
      const maxX=Math.min(image.naturalWidth,Math.ceil(Math.max(...polygon.map(p=>p.x)))), maxY=Math.min(image.naturalHeight,Math.ceil(Math.max(...polygon.map(p=>p.y))));
      const width=Math.max(1,maxX-minX),height=Math.max(1,maxY-minY);
      const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Lasso processor उपलब्ध नहीं है।");
      ctx.beginPath();polygon.forEach((p,i)=>{const x=p.x-minX,y=p.y-minY;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.closePath();ctx.clip();
      ctx.drawImage(image,-minX,-minY);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Lasso selection export नहीं हो सका।")),"image/png"));
      const src=URL.createObjectURL(blob);urlsRef.current.push(src);
      const region:LayoutItem={id:uid(),name:selected.name+" · lasso region",src,pageId:selected.pageId,x:selected.x+minX/image.naturalWidth*selected.w,y:selected.y+minY/image.naturalHeight*selected.h,w:width/image.naturalWidth*selected.w,h:height/image.naturalHeight*selected.h,brightness:100,contrast:100,sharpness:0};
      setItems(old=>[...old,region]);setSelectedId(region.id);setSelectedIds([region.id]);
      setStatus("Lasso से चुना हुआ हिस्सा transparent background के साथ अलग editable layer बन गया है। Original photo सुरक्षित है।");
    } catch(error) { setStatus(error instanceof Error?error.message:"Lasso selection extract नहीं हो सका।"); }
    finally { lassoPointsRef.current=[];setLassoPoints([]); }
  };

  const rotateSelected = async (degrees: number) => {
    if (!selected) return;
    const image = new Image(); image.src = selected.src;
    try {
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Image rotate के लिए load नहीं हुई।")); });
      const swap = Math.abs(degrees) % 180 === 90;
      const canvas = document.createElement("canvas");
      canvas.width = swap ? image.naturalHeight : image.naturalWidth;
      canvas.height = swap ? image.naturalWidth : image.naturalHeight;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Rotate canvas उपलब्ध नहीं है।");
      ctx.translate(canvas.width / 2, canvas.height / 2); ctx.rotate(degrees * Math.PI / 180);
      ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Rotate image save नहीं हो सकी।")), "image/png"));
      const src = URL.createObjectURL(blob); urlsRef.current.push(src); saveEditSnapshot();
      setItems(old => old.map(item => item.id === selected.id ? { ...item, src, originalSrc: item.originalSrc || item.src, w: swap ? item.h : item.w, h: swap ? item.w : item.h, rotation: 0 } : item));
      setStatus("Image rotate हो गई।");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Rotate लागू नहीं हो सका।"); }
  };

  const updateImageFilter = (key: "brightness" | "contrast" | "sharpness", value: number) => {
    if (!selected) return;
    saveEditSnapshot();
    setItems(old => old.map(item => item.id === selected.id ? { ...item, [key]: value } : item));
  };

  const undoEdit = () => {
    const previous = editHistory[editHistory.length - 1];
    if (!previous) return;
    setRedoHistory(old => [...old, items.map(item => ({ ...item }))]);
    setItems(previous.map(item => ({ ...item })));
    setEditHistory(old => old.slice(0, -1));
    setStatus("पिछला image edit undo कर दिया गया।");
  };
  const redoEdit = () => {
    const next = redoHistory[redoHistory.length - 1];
    if (!next) return;
    setEditHistory(old => [...old, items.map(item => ({ ...item }))]);
    setItems(next.map(item => ({ ...item })));
    setRedoHistory(old => old.slice(0, -1));
    setStatus("पिछला edit फिर से लागू कर दिया गया।");
  };

  const resetSelected = () => {
    if (!selected) return;
    saveEditSnapshot();
    setItems(old => old.map(item => item.id === selected.id ? { ...item, src: item.originalSrc || item.src, originalSrc: undefined, brightness: 100, contrast: 100, sharpness: 0, rotation: 0 } : item));
    setCropRect({ left: "0", top: "0", width: "100", height: "100" });
    setStatus("Selected image के edits reset कर दिए गए।");
  };

  const createPhotoSheet = () => {
    const source = selected;
    if (!source) { setStatus("पहले photo select करें।"); return; }
    const count = Math.max(1, Math.min(30, Number(photoCopies) || 8));
    const mmToX = 794 / pageSize.w, mmToY = 1123 / pageSize.h;
    const w = Math.max(20, Number(photoWidthMm) || 35) * mmToX;
    const h = Math.max(20, Number(photoHeightMm) || 45) * mmToY;
    const gap = 2 * mmToX;
    const left = Math.max(0, Number(pageMargins.left) || 0) * mmToX;
    const right = 794 - Math.max(0, Number(pageMargins.right) || 0) * mmToX;
    const top = Math.max(0, Number(pageMargins.top) || 0) * mmToY;
    const bottom = 1123 - Math.max(0, Number(pageMargins.bottom) || 0) * mmToY;
    const cols = Math.max(1, Math.min(count, Math.floor((right - left + gap) / (w + gap))));
    const rows = Math.max(1, Math.floor((bottom - top + gap) / (h + gap)));
    const capacity = cols * rows;
    const actualCount = Math.min(count, capacity);
    const startX = left + Math.max(0, (right - left - (cols * w + (cols - 1) * gap)) / 2);
    const usedRows = Math.ceil(actualCount / cols);
    const startY = top + Math.max(0, (bottom - top - (usedRows * h + (usedRows - 1) * gap)) / 2);
    const copies = Array.from({ length: actualCount }, (_, index) => ({ ...source, id: uid(), name: source.name + " · copy " + (index + 1), x: startX + (index % cols) * (w + gap), y: startY + Math.floor(index / cols) * (h + gap), w, h }));
    setItems(old => [...old, ...copies.map(i => ({ ...i, pageId: activePage }))]);
    setMode("photo"); setStatus(actualCount + " copies का photo sheet बनाया गया।" + (actualCount < count ? " इस page पर margins और photo size के अनुसार अधिकतम " + capacity + " copies fit हुईं; बाकी के लिए दूसरा page जोड़ें।" : " Print से पहले size और spacing जाँचें।"));
  };
  const arrangeGrid = () => {
    const count = pageItems.length; if (!count) return;
    const mmToX = 794 / pageSize.w, mmToY = 1123 / pageSize.h;
    const left = Math.max(0, Number(pageMargins.left) || 0) * mmToX;
    const right = 794 - Math.max(0, Number(pageMargins.right) || 0) * mmToX;
    const top = Math.max(0, Number(pageMargins.top) || 0) * mmToY;
    const bottom = 1123 - Math.max(0, Number(pageMargins.bottom) || 0) * mmToY;
    const gap = 4 * mmToX;
    const cols = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / cols);
    const cellW = (right - left - gap * (cols + 1)) / cols, cellH = (bottom - top - gap * (rows + 1)) / rows;
    setItems(old => old.map(item => {
      if (item.pageId !== activePage) return item;
      const index = pageItems.findIndex(p => p.id === item.id);
      const ratio = item.w / item.h, scale = Math.min((cellW - 12) / item.w, (cellH - 12) / item.h);
      const w = item.w * scale, h = item.h * scale;
      return { ...item, x: left + gap + (index % cols) * (cellW + gap) + (cellW - w) / 2, y: top + gap + Math.floor(index / cols) * (cellH + gap) + (cellH - h) / 2, w, h };
    }));
    setMode("grid"); setStatus("इस page के photos automatic grid में arrange किए गए।");
  };
  const handleAssistantCommand = () => {
    if (!selected) { setStatus("पहले canvas या thumbnail से photo/PDF page select करें।"); return; }
    const command = assistantCommand.trim().toLowerCase();
    if (!command) return;
    const amountMatch = command.match(/(\d+(?:\.\d+)?)/);
    const amount = amountMatch ? Number(amountMatch[1]) : 10;
    const decrease = /decrease|reduce|lower|कम|घटा|घटाओ|कम करो/.test(command);
    if (/brightness|bright|रोशनी|उजाला|चमक/.test(command)) {
      updateImageFilter("brightness", Math.max(0, Math.min(300, (selected.brightness ?? 100) + (decrease ? -amount : amount))));
      setStatus("Selected photo की brightness " + (decrease ? "कम" : "बढ़ा") + " दी गई। Original upload सुरक्षित है।");
    } else if (/contrast/.test(command)) {
      updateImageFilter("contrast", Math.max(0, Math.min(300, (selected.contrast ?? 100) + (decrease ? -amount : amount))));
      setStatus("Selected photo का contrast update कर दिया गया।");
    } else if (/sharp|शार्प/.test(command)) {
      updateImageFilter("sharpness", Math.max(0, Math.min(5, (selected.sharpness ?? 0) + (decrease ? -1 : 1))));
      setStatus("Selected photo की sharpness update कर दी गई।");
    } else if (/select|choose|crop|region|area|हिस्सा|भाग|चुन/.test(command)) {
      setRegionMode(true);
      setStatus("अब PDF page/photo के अंदर जिस हिस्से को अलग edit करना है, उस पर drag करें। फिर Apply crop या brightness/contrast इस्तेमाल करें।");
    } else if (/rotate|घुमा/.test(command)) {
      void rotateSelected(/left|anticlockwise|बाएं|बाएँ/.test(command) ? -90 : 90);
    } else if (/reset|original|मूल|रीसेट/.test(command)) {
      resetSelected();
    } else if (/undo|वापस/.test(command)) {
      undoEdit();
    } else {
      setStatus("Command समझ नहीं आया। उदाहरण: “brightness 20% बढ़ाओ”, “contrast 10 कम करो”, “इस हिस्से को select करो”, “rotate right” या “reset photo”.");
    }
    setAssistantCommand("");
  };
  const print = () => { if (!items.length) { setStatus("Print से पहले files जोड़ें।"); return; } window.print(); };
  const saveBlob = (blob: Blob, filename: string) => {
    // The displayed size and downloaded file both use this exact finalized Blob.
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename;
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const renderPageCanvas = async (pageId: number, format: "image/png" | "image/jpeg" = "image/png") => {
    // 794 × 1123 is the editor's A4-like logical canvas at approximately 96 DPI.
    // Scale the exported raster to the selected physical page size and output DPI.
    const requestedDpi = exportDpi === "custom" ? Number(customDpi) : Number(exportDpi);
    const autoResolution = exportDpi === "0";
    const dpi = autoResolution ? 0 : Math.max(72, Math.min(1200, Number.isFinite(requestedDpi) ? requestedDpi : 300));
    // Auto (0 DPI) exports at the editor's native page canvas resolution without DPI upscaling.
    const scaleX = autoResolution ? 1 : (pageSize.w / 25.4 * dpi) / 794;
    const scaleY = autoResolution ? 1 : (pageSize.h / 25.4 * dpi) / 1123;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(794 * scaleX));
    canvas.height = Math.max(1, Math.round(1123 * scaleY));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing canvas उपलब्ध नहीं है।");
    context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height);
    for (const item of items.filter(entry => entry.pageId === pageId)) {
      const image = new Image(); image.crossOrigin = "anonymous"; image.src = item.src;
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error(item.name + " load नहीं हुई।")); });
      context.save();
      context.filter = `brightness(${item.brightness ?? 100}%) contrast(${item.contrast ?? 100}%)`;
      const x=item.x*scaleX, y=item.y*scaleY, w=item.w*scaleX, h=item.h*scaleY;
      if (item.rotation) {
        context.translate(x+w/2,y+h/2); context.rotate((item.rotation*Math.PI)/180);
        context.drawImage(image,-w/2,-h/2,w,h);
      } else context.drawImage(image,x,y,w,h);
      context.restore();

      // Match the sharpness filter used by the on-screen preview and print output.
      // Apply a bounded 3×3 convolution only to this item's rendered rectangle.
      const strength = Math.max(0, Math.min(5, Number(item.sharpness ?? 0)));
      if (strength > 0) {
        const left = Math.max(0, Math.floor(x));
        const top = Math.max(0, Math.floor(y));
        const right = Math.min(canvas.width, Math.ceil(x + w));
        const bottom = Math.min(canvas.height, Math.ceil(y + h));
        const regionWidth = right - left;
        const regionHeight = bottom - top;
        if (regionWidth > 2 && regionHeight > 2) {
          const pixels = context.getImageData(left, top, regionWidth, regionHeight);
          const input = new Uint8ClampedArray(pixels.data);
          const centerWeight = 1 + 4 * strength;
          for (let py = 1; py < regionHeight - 1; py++) {
            for (let px = 1; px < regionWidth - 1; px++) {
              const index = (py * regionWidth + px) * 4;
              for (let channel = 0; channel < 3; channel++) {
                const value =
                  input[index + channel] * centerWeight -
                  strength * (
                    input[index - 4 + channel] +
                    input[index + 4 + channel] +
                    input[index - regionWidth * 4 + channel] +
                    input[index + regionWidth * 4 + channel]
                  );
                pixels.data[index + channel] = Math.max(0, Math.min(255, value));
              }
            }
          }
          context.putImageData(pixels, left, top);
        }
      }
    }
    return canvas;
  };
  const canvasBlob = (canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg", quality?: number) =>
    new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Image export नहीं हो सकी।")),type,quality));
  const formatFileSize = (bytes: number) => bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  const verifyAndDownload = (blob: Blob, filename: string, limitBytes: number) => {
    saveBlob(blob, filename);
    const actual = formatFileSize(blob.size);
    if (limitBytes > 0 && blob.size > limitBytes) {
      return `${actual} (target ${formatFileSize(limitBytes)} से थोड़ा अधिक; download जारी)`;
    }
    return actual;
  };
  const compressJpegToLimit = async (canvas: HTMLCanvasElement, targetBytes: number) => {
    // First lower JPEG quality, then progressively downsample. This is much more
    // reliable for strict 100/200 KB targets than quality-only compression.
    const target = Math.max(1024, Math.floor(targetBytes));
    let scale = 1;
    let best: Blob | null = null;
    let working = canvas;
    for (let pass = 0; pass < 12; pass++) {
      let low = 0.05, high = 0.94, candidate: Blob | null = null;
      for (let i = 0; i < 10; i++) {
        const q = (low + high) / 2;
        const blob = await canvasBlob(working, "image/jpeg", q);
        if (blob.size <= target) { candidate = blob; low = q; }
        else high = q;
      }
      if (candidate) return candidate;
      const lowestQuality = await canvasBlob(working, "image/jpeg", 0.05);
      if (!best || lowestQuality.size < best.size) best = lowestQuality;
      const nextScale = scale * 0.82;
      const nextWidth = Math.max(1, Math.round(canvas.width * nextScale));
      const nextHeight = Math.max(1, Math.round(canvas.height * nextScale));
      if (nextScale < 0.08 || Math.min(nextWidth, nextHeight) < 180) break;
      const next = document.createElement("canvas");
      next.width = nextWidth; next.height = nextHeight;
      const ctx = next.getContext("2d");
      if (!ctx) break;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, next.width, next.height);
      ctx.drawImage(canvas, 0, 0, next.width, next.height);
      working = next; scale = nextScale;
    }
    // Never silently fail a download just because the exact target is unattainable.
    return best ?? await canvasBlob(working, "image/jpeg", 0.05);
  };
  const createPdf = async (pageIds: number[], targetBytes = 0) => {
    const pdf=await PDFDocument.create();
    const widthPt=pageSize.w*72/25.4, heightPt=pageSize.h*72/25.4;
    const perPageTarget=targetBytes>0?Math.max(1024,Math.floor(targetBytes/pageIds.length)):0;
    for (const pageId of pageIds) {
      const canvas=await renderPageCanvas(pageId);
      const imageBlob=perPageTarget>0?await compressJpegToLimit(canvas,perPageTarget):await canvasBlob(canvas,"image/png");
      const embedded=imageBlob.type==="image/jpeg"?await pdf.embedJpg(await imageBlob.arrayBuffer()):await pdf.embedPng(await imageBlob.arrayBuffer());
      const pdfPage=pdf.addPage([widthPt,heightPt]);
      pdfPage.drawImage(embedded,{x:0,y:0,width:widthPt,height:heightPt});
    }
    return new Blob([await pdf.save() as BlobPart],{type:"application/pdf"});
  };
  const runDownload = async (kind: "all-pdf" | "current-pdf" | "separate-pdf" | "current-png" | "current-jpg" | "all-png" | "all-jpg") => {
    if (!items.length) { setStatus("Download से पहले files जोड़ें।"); return; }
    setBusy(true);
    try {
      const pageIds=pages.filter(page=>items.some(item=>item.pageId===page.id)).map(page=>page.id);
      const selectedLimitKb=maxFileSizeKb==="custom"?Number(customFileSizeKb):Number(maxFileSizeKb);
      if(maxFileSizeKb==="custom"&&(!Number.isFinite(selectedLimitKb)||selectedLimitKb<1)){setStatus("Custom maximum file size कम से कम 1 KB होना चाहिए।");return;}
      const limitBytes=selectedLimitKb>0?Math.floor(selectedLimitKb*1024):0;
      if (kind==="all-pdf") {
        const blob=await createPdf(pageIds,limitBytes); const size=verifyAndDownload(blob,"CSCSKB-Smart-Editor.pdf",limitBytes);
        setStatus(`सभी pages की PDF download शुरू हुई। Final file size: ${size}. Downloaded bytes are the same as this verified file.`);
      } else if (kind==="current-pdf") {
        const blob=await createPdf([activePage],limitBytes); const size=verifyAndDownload(blob,`CSCSKB-Page-${activePage}.pdf`,limitBytes);
        setStatus(`चुने हुए page की PDF download शुरू हुई। Final file size: ${size}.`);
      } else if (kind==="separate-pdf") {
        const zip=new JSZip();
        for (const id of pageIds) zip.file(`Page-${id}.pdf`,await createPdf([id],limitBytes?Math.floor(limitBytes/pageIds.length):0));
        const blob=await zip.generateAsync({type:"blob"}); const size=verifyAndDownload(blob,"CSCSKB-Separate-PDFs.zip",limitBytes);
        setStatus(`हर page की अलग PDF ZIP में download हुई। Final ZIP size: ${size}.`);
      } else if (kind==="current-png" || kind==="current-jpg") {
        const type=kind==="current-png"?"image/png":"image/jpeg";
        const canvas=await renderPageCanvas(activePage,type);
        const blob=limitBytes>0&&type==="image/jpeg"?await compressJpegToLimit(canvas,limitBytes):await canvasBlob(canvas,type,type==="image/jpeg"?0.94:undefined);
        const filename=`CSCSKB-Page-${activePage}.${type==="image/png"?"png":"jpg"}`; const size=verifyAndDownload(blob,filename,limitBytes);
        setStatus(`चुने हुए page की image download हुई। Final file size: ${size}.`);
      } else {
        const type=kind==="all-png"?"image/png":"image/jpeg", ext=type==="image/png"?"png":"jpg";
        const zip=new JSZip();
        for (const id of pageIds) {
          const canvas=await renderPageCanvas(id,type);
          const target=limitBytes>0?Math.floor(limitBytes/pageIds.length):0;
          const blob=target>0&&type==="image/jpeg"?await compressJpegToLimit(canvas,target):await canvasBlob(canvas,type,type==="image/jpeg"?0.94:undefined);
          zip.file(`Page-${id}.${ext}`,blob);
        }
        const blob=await zip.generateAsync({type:"blob"}); const filename=`CSCSKB-Pages-${ext.toUpperCase()}.zip`; const size=verifyAndDownload(blob,filename,limitBytes);
        setStatus(`सभी pages की images ZIP में download हुई। Final ZIP size: ${size}.`);
      }
    } catch(error) {
      setStatus(error instanceof Error?"Download नहीं हो सका: "+error.message:"Download नहीं हो सका।");
    } finally { setBusy(false); }
  };

  return <main className="editor">
    <svg aria-hidden="true" width="0" height="0" style={{position:"absolute"}}><defs>{[0,1,2,3,4,5].map(level=><filter key={level} id={"sharpness-"+level}><feConvolveMatrix order="3" kernelMatrix={level===0?"0 0 0 0 1 0 0 0 0":`0 -${level} 0 -${level} ${1+4*level} -${level} 0 -${level} 0`} divisor="1" preserveAlpha="true" /></filter>)}</defs></svg>
    <style jsx>{`
      .editor{max-width:1600px;margin:auto;padding:0 0 30px;font-family:Arial,sans-serif;color:#172033;background:#f4f6fb;min-height:100vh}
      .top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#071b3b;color:#fff;padding:13px 18px;align-items:center}.back{color:#fff;text-decoration:none;font-weight:700}
      h1{font-size:clamp(20px,2.5vw,28px);margin:0;color:#fff}.intro{color:#dbe6f7;line-height:1.4;margin:0;font-size:12px}
      .toolbar,.panel{display:flex;gap:7px;align-items:center;flex-wrap:wrap;padding:7px 10px;background:#fff;border:1px solid #dce3ef;border-radius:10px;margin:7px 10px}
      .btn{border:0;border-radius:7px;padding:8px 10px;background:#1769d2;color:white;font-weight:700;cursor:pointer}.secondary{background:white;color:#243b60;border:1px solid #cbd5e1}.btn:disabled,.icon-btn:disabled{opacity:.45;cursor:not-allowed}
      .download-menu{position:relative}.download-menu>summary{list-style:none}.download-menu>summary::-webkit-details-marker{display:none}.download-options{position:absolute;right:0;top:calc(100% + 6px);z-index:50;display:grid;gap:5px;min-width:210px;padding:9px;background:#fff;border:1px solid #cbd5e1;border-radius:9px;box-shadow:0 8px 24px #17203322}.download-options strong{font-size:11px;color:#64748b;padding:4px 5px 0}.download-options button{border:0;border-radius:6px;background:#f3f6fb;color:#243b60;text-align:left;padding:8px;font-size:12px;cursor:pointer}.download-options button:disabled{opacity:.45;cursor:not-allowed}.compact-toolbar{position:sticky;top:0;z-index:20;box-shadow:0 2px 8px #17203312}.dpi-menu{gap:5px}.dpi-menu select,.dpi-menu input{max-width:105px;border:1px solid #cbd5e1;border-radius:5px;padding:3px;background:#fff;color:#243b60;font-size:12px}.top-left-workspace{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:flex-start;gap:10px;margin:6px;padding:8px;background:#f8fbff;border:1px solid #dbe5f2;border-radius:10px}.top-left-workspace .pages{display:flex;flex-wrap:wrap;gap:6px}.quick-image-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 8px;border-left:2px solid #c7d9f3;max-width:100%}.quick-image-controls .field{display:grid;gap:3px;min-width:125px;font-size:11px}.quick-image-controls input[type=range]{width:130px}.quick-image-controls .small{font-size:11px}.quick-image-controls p{flex-basis:100%;margin:0}.icon-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:34px;padding:6px 9px;border:1px solid #d5deeb;border-radius:8px;background:#fff;color:#243b60;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}.icon-btn.selected{background:#eaf2ff;border-color:#7ba8e8}.toolbar-spacer{flex:1}.print-btn{white-space:nowrap}
      .status{min-height:18px;color:#28553d;margin:4px 14px;font-size:12px}.workspace{display:grid;grid-template-columns:minmax(210px,230px) minmax(0,1fr) minmax(280px,320px);gap:9px;align-items:start;padding:0 10px;min-height:calc(100vh - 150px)}.workspace>.side:first-child{display:grid}.side-details{min-width:0;position:sticky;top:52px;max-height:calc(100vh - 65px);overflow:auto}.side-details>summary{cursor:pointer;list-style:none;padding:9px 12px;background:#fff;border:1px solid #dce3ef;border-radius:9px;color:#243b60;font-weight:700;font-size:13px;position:sticky;top:0;z-index:2}.side-details>summary::-webkit-details-marker{display:none}.side-details[open]>.side{margin-top:8px}.stage-wrap{min-width:0;min-height:0}.pages{margin-bottom:6px}
      .stage-wrap{padding:10px;background:#e8edf6;border:1px solid #d4ddec;border-radius:9px;min-width:0;min-height:0;display:flex;flex-direction:column}.stage{position:relative;max-width:100%;margin:0 auto;flex:0 0 auto;aspect-ratio:210/297;background:white;overflow:hidden;box-shadow:0 3px 14px #17251f22;touch-action:pan-y pinch-zoom}
      .placed{position:absolute;border:1px dashed transparent;cursor:move;box-sizing:border-box;touch-action:none;user-select:none;-webkit-user-select:none}.placed.active{border:2px solid #176b4d}.placed.multi{outline:1px solid #7aa58b}.placed img{width:100%;height:100%;object-fit:fill;pointer-events:none;display:block}.edit-controls{display:grid;gap:8px;padding:9px;border:1px solid #dce5de;border-radius:8px}.edit-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      .resize-handle{position:absolute;width:11px;height:11px;border:1px solid white;border-radius:50%;background:#176b4d;z-index:3;touch-action:none}
      .nw{left:-6px;top:-6px;cursor:nwse-resize}.ne{right:-6px;top:-6px;cursor:nesw-resize}.sw{left:-6px;bottom:-6px;cursor:nesw-resize}.se{right:-6px;bottom:-6px;cursor:nwse-resize}
      .n{left:calc(50% - 5px);top:-6px;cursor:ns-resize}.s{left:calc(50% - 5px);bottom:-6px;cursor:ns-resize}.w{left:-6px;top:calc(50% - 5px);cursor:ew-resize}.e{right:-6px;top:calc(50% - 5px);cursor:ew-resize}
      .side{background:white;border:1px solid #dce3ef;border-radius:9px;padding:10px;display:grid;gap:9px;min-width:0}.side h2{font-size:17px;margin:0}.field{display:grid;gap:4px;font-size:12px;font-weight:700;color:#53645a}.field input,.field select{width:100%;box-sizing:border-box;padding:8px;border:1px solid #cbd9ce;border-radius:7px;background:white;color:#17251f}
      .thumbs{display:grid;gap:7px}.thumb{display:grid;grid-template-columns:20px 54px minmax(0,1fr);gap:8px;align-items:center;padding:6px;border:1px solid #dce5de;border-radius:8px;cursor:pointer;background:white}.thumb.chosen{border-color:#176b4d;background:#f1f8f3}.thumb input[type=checkbox]{width:17px;height:17px;accent-color:#176b4d}.thumb img{width:54px;height:54px;object-fit:contain;background:#f5f7f5}.small{font-size:12px;color:#5c6b62;overflow-wrap:anywhere}
      .pages{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.pagebtn{padding:7px 9px;border:1px solid #cbd9ce;border-radius:7px;background:white;color:#24533d}.pagebtn.active{background:#176b4d;color:white}
      .margin-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.print-pages{display:none}
      @media(max-width:1180px){.workspace{grid-template-columns:minmax(190px,220px) minmax(0,1fr)}.side-details{grid-column:1/-1;position:static;max-height:none}.side-details>.side{grid-template-columns:repeat(2,minmax(0,1fr))}} @media(max-width:760px){.top-left-workspace{align-items:stretch}.quick-image-controls{border-left:0;border-top:2px solid #c7d9f3;padding:8px 0}.quick-image-controls .field{min-width:calc(50% - 8px)}.quick-image-controls input[type=range]{width:100%}.workspace{grid-template-columns:1fr}.workspace>.side:first-child{grid-template-columns:1fr 1fr}.side-details{grid-column:auto}.side-details>.side{grid-template-columns:1fr}.stage{width:min(100%,480px)}.toolbar,.panel{margin:6px}.compact-toolbar{gap:5px;padding:6px}.icon-btn{font-size:11px;padding:5px 7px;min-height:32px}.toolbar-spacer{display:none}.editor{padding-bottom:12px}}
      /* Mobile editor: keep the canvas and controls inside the viewport. */
      @media(max-width:760px){
        .editor{width:100%;max-width:100%;overflow-x:clip;padding-bottom:calc(24px + env(safe-area-inset-bottom))}
        .top{padding:9px 12px;gap:6px;align-items:flex-start}
        .top>div{min-width:0;flex:1}
        .top h1{font-size:17px;line-height:1.2}
        .top .small{width:100%;font-size:11px}
        .compact-toolbar{position:sticky;top:0;display:flex;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;max-width:calc(100% - 12px);gap:6px;padding:7px;margin:6px;border-radius:10px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
        .compact-toolbar .icon-btn{flex:0 0 auto;min-height:36px;font-size:12px;padding:7px 9px}
        .compact-toolbar .toolbar-spacer{display:none}
        .download-menu{flex:0 0 auto}
        .download-options{position:fixed;right:8px;left:8px;top:auto;bottom:calc(12px + env(safe-area-inset-bottom));min-width:0;max-height:55dvh;overflow:auto;z-index:1000}
        .status{margin:6px 12px;overflow-wrap:anywhere}
        .workspace{display:flex;flex-direction:column;gap:10px;padding:0 8px;min-height:0;width:100%}
        .workspace>.stage-wrap{order:0;width:100%;padding:7px}
        .workspace>.side:first-child{order:1;width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        .workspace>.side:first-child h2,.workspace>.side:first-child hr,.workspace>.side:first-child>.small,.workspace>.side:first-child>p,.workspace>.side:first-child>.edit-controls{grid-column:1/-1}
        .workspace>.side:first-child .field{min-width:0}
        .workspace>.side:first-child .margin-grid{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
        .workspace>.side:first-child>.btn{min-width:0;white-space:normal;overflow-wrap:anywhere}
        .side-details{order:2;width:100%;position:static;max-height:none;overflow:visible}
        .side-details>.side{display:grid;grid-template-columns:minmax(0,1fr)}
        .side-details>summary{position:static}
        .stage{width:100%!important;max-width:100%;height:auto}
        .stage-wrap,.side,.side-details{min-width:0;max-width:100%}
        .pages{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}
        .pagebtn{flex:0 0 auto}
        .field input,.field select{min-width:0;font-size:16px}
        .edit-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
        .thumb{grid-template-columns:20px 48px minmax(0,1fr)}
        .thumb img{width:48px;height:48px}
      }
      @media(max-width:380px){
        .workspace>.side:first-child{grid-template-columns:minmax(0,1fr)}
        .workspace>.side:first-child h2,.workspace>.side:first-child hr,.workspace>.side:first-child>.small,.workspace>.side:first-child>p,.workspace>.side:first-child>.edit-controls,.workspace>.side:first-child .margin-grid{grid-column:1}
        .top h1{font-size:16px}
      }
      @media print{@page{size:${pageSize.w}mm ${pageSize.h}mm;margin:0}:global(body){margin:0!important}:global(body *){visibility:hidden!important}.editor,.editor *{visibility:visible!important}.editor{position:absolute!important;inset:0!important;padding:0!important;margin:0!important;max-width:none!important;width:100%!important}.editor>:not(.print-pages){display:none!important}.print-pages{display:block!important;visibility:visible!important}.print-page{position:relative;width:${pageSize.w}mm;height:${pageSize.h}mm;overflow:hidden;page-break-after:always;break-after:page}.print-page:last-child{page-break-after:auto;break-after:auto}.print-item{position:absolute;box-sizing:border-box}.print-item img{display:block;width:100%;height:100%;object-fit:fill}}
    `}</style>
    <div className="top"><a className="back" href="/document-tools">← Document Actions</a><div><h1>CSCSKB Online | Smart AI Editor ✨</h1><p className="intro">Document · Photo · PDF · Image Editor</p></div><span className="small" style={{color:"#dbe6f7"}}>{preset} · {pageSize.w} × {pageSize.h} mm · {orientation === "portrait" ? "Portrait" : "Landscape"}</span></div>
    <section className="toolbar compact-toolbar" aria-label="Editor tools">
      <label className="icon-btn" title="Upload images or PDFs">＋ Upload<input type="file" accept="image/*,application/pdf,.pdf" multiple onChange={addFiles} hidden /></label>
      <button type="button" className="icon-btn" title="Rotate selected photo 90° clockwise" aria-label="Rotate selected photo 90° clockwise" onClick={()=>void rotateSelected(90)} disabled={!selected}>↻</button>
      <button type="button" className={"icon-btn "+(cropMode?"selected":"")} title="Crop selected photo: drag to select area" aria-label="Crop selected photo" onClick={()=>{if(!selected){setStatus("पहले एक photo select करें।");return;}setRegionMode(false);setRegionStart(null);setCropRect({left:"0",top:"0",width:"100",height:"100"});setCropMode(v=>!v);setStatus(cropMode?"Crop mode बंद हुआ।":"Crop mode चालू है: photo पर mouse से drag करके area चुनें, फिर Apply Crop दबाएँ।");}} disabled={!selected}>✂</button>
      <button type="button" className={"icon-btn "+(regionMode?"selected":"")} title="Rectangular selection: drag over a photo to extract a separate editable region" aria-label="Rectangular selection" onClick={()=>{if(!selected){setStatus("पहले एक photo select करें।");return;}setCropMode(false);setLassoMode(false);setRegionStart(null);setCropRect({left:"0",top:"0",width:"100",height:"100"});setRegionMode(v=>!v);setStatus(regionMode?"Rectangular selection बंद हुआ।":"Rectangular Select चालू: photo के अंदर drag करके area चुनें।");}} disabled={!selected}>▭ Rect Select</button>
      <button type="button" className={"icon-btn "+(lassoMode?"selected":"")} title="Freehand lasso: draw around an area to extract it as a separate editable layer" aria-label="Freehand lasso selection" onClick={()=>{if(!selected){setStatus("पहले एक photo select करें।");return;}setCropMode(false);setRegionMode(false);setRegionStart(null);lassoPointsRef.current=[];setLassoPoints([]);setLassoMode(v=>!v);setStatus(lassoMode?"Lasso selection बंद हुआ।":"Freehand Lasso चालू: photo के अंदर mouse या finger से मनचाहा आकार बनाएं।");}} disabled={!selected}>〰 Lasso</button>
      <button className="icon-btn" title="Create photo sheet" onClick={createPhotoSheet} disabled={!selected}>▤ Photo sheet</button>
      <span className="toolbar-spacer" />
      <button className={"icon-btn "+(zoomMode==="fit-page"?"selected":"")} onClick={()=>setZoomMode("fit-page")}>Fit page</button>
      <button className={"icon-btn "+(zoomMode==="fit-width"?"selected":"")} onClick={()=>setZoomMode("fit-width")}>Fit width</button>
      <button className="icon-btn" onClick={()=>{setZoomMode("custom");setZoomPercent(v=>Math.max(40,v-10));}}>−</button>
      <strong className="small">{zoomMode==="fit-page"?"Fit Page":zoomMode==="fit-width"?"Fit Width":zoomPercent+"%"}</strong>
      <button className="icon-btn" onClick={()=>{setZoomMode("custom");setZoomPercent(v=>Math.min(180,v+10));}}>＋</button>
      <label className="icon-btn dpi-menu" title="Export resolution">DPI
        <select aria-label="Export resolution in DPI" value={exportDpi} onChange={e => setExportDpi(e.target.value)}>
          <option value="0">0 DPI — Auto</option><option value="150">150 DPI</option><option value="300">300 DPI</option><option value="600">600 DPI</option><option value="custom">Custom</option>
        </select>
      </label>
      {exportDpi === "custom" && <label className="icon-btn dpi-menu">Custom <input aria-label="Custom DPI" type="number" min="72" max="1200" step="1" value={customDpi} onChange={e => setCustomDpi(e.target.value)} style={{width:66}} /></label>}
      <details className="download-menu"><summary className="icon-btn" aria-disabled={!items.length || busy}>↓ Download options ▾</summary><div className="download-options"><label className="field">Max file size<select value={maxFileSizeKb} onChange={e=>setMaxFileSizeKb(e.target.value)}><option value="0">No limit (best quality)</option>{Array.from({length:10},(_,i)=>(i+1)*100).map(kb=><option key={kb} value={String(kb)}>{kb} KB</option>)}<option value="custom">Custom…</option></select></label>{maxFileSizeKb==="custom"&&<label className="field">Custom maximum (KB)<input type="number" min="1" step="1" value={customFileSizeKb} onChange={e=>setCustomFileSizeKb(e.target.value)} placeholder="Enter size in KB"/><span className="small">Final downloaded file will be checked against this maximum.</span></label>}<strong>PDF</strong><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("all-pdf")}>All pages — one PDF</button><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("current-pdf")}>Current page — PDF</button><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("separate-pdf")}>Separate PDFs — ZIP</button><strong>Image</strong><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("current-png")}>Current page — PNG</button><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("current-jpg")}>Current page — JPG</button><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("all-png")}>All pages — PNG ZIP</button><button type="button" disabled={!items.length||busy} onClick={()=>void runDownload("all-jpg")}>All pages — JPG ZIP</button></div></details>
    </section>
    <section className="top-left-workspace" aria-label="Page and selected image controls">
      <div className="pages">{pages.map(p => <button key={p.id} className={"pagebtn " + (activePage === p.id ? "active" : "")} onClick={() => setActivePage(p.id)}>{p.label} ({items.filter(i => i.pageId === p.id).length})</button>)}</div>
      {selected && <div className="quick-image-controls">
        <strong className="small">Selected image · Brightness / Contrast / Sharpness</strong>
        <label className="field">Brightness: {selected.brightness ?? 100}%<input aria-label="Brightness" type="range" min="50" max="150" value={selected.brightness ?? 100} onChange={e=>updateImageFilter("brightness",Number(e.target.value))}/></label>
        <label className="field">Contrast: {selected.contrast ?? 100}%<input aria-label="Contrast" type="range" min="50" max="150" value={selected.contrast ?? 100} onChange={e=>updateImageFilter("contrast",Number(e.target.value))}/></label>
        <label className="field">Sharpness: {selected.sharpness ?? 0}<input aria-label="Sharpness" type="range" min="0" max="5" value={selected.sharpness ?? 0} onChange={e=>updateImageFilter("sharpness",Number(e.target.value))}/></label>
        <button className="btn secondary" onClick={undoEdit} disabled={!editHistory.length}>Undo (Ctrl+Z)</button>
        <button className="btn secondary" onClick={redoEdit} disabled={!redoHistory.length}>Redo (Ctrl+Y)</button>
        <button className="btn secondary" onClick={resetSelected}>Reset image</button>
        <p className="small">Crop values are percentages of the original image. Brightness, contrast and sharpness filters are applied to the preview and print output.</p>
      </div>}
    </section>
    <section className="panel">
      <label className="field">Page size<select value={preset} onChange={e => setPreset(e.target.value as PagePreset)}>{["A4","A3","A5","Legal","Custom"].map(p => <option key={p}>{p}</option>)}</select></label>
      <label className="field">Orientation<select aria-label="Page orientation" value={orientation} onChange={e => setOrientation(e.target.value as "portrait" | "landscape")}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
      {preset === "Custom" && <><label className="field">Width (mm)<input type="number" min="20" value={customW} onChange={e => setCustomW(e.target.value)} /></label><label className="field">Height (mm)<input type="number" min="20" value={customH} onChange={e => setCustomH(e.target.value)} /></label></>}
      <label className="field">Workflow<select value={mode} onChange={e => setMode(e.target.value as "manual" | "grid" | "photo")}><option value="manual">Manual layout</option><option value="grid">Automatic collage</option><option value="photo">Photo sheet</option></select></label>
      {selected && <div className="field" style={{display:"grid",gap:7}}><strong>Selected photo dimensions</strong><label className="field">Unit<select aria-label="Photo dimension unit" value={dimensionUnit} onChange={e => setDimensionUnit(e.target.value as "px" | "cm" | "mm")}><option value="px">Pixels (px)</option><option value="cm">Centimeters (cm)</option><option value="mm">Millimeters (mm)</option></select></label><label className="field">Width ({dimensionUnit})<input type="number" min="1" step="0.1" value={(dimensionUnit==="px"?selected.w:dimensionUnit==="cm"?selected.w/794*pageSize.w/10:selected.w/794*pageSize.w).toFixed(1)} onChange={e => {const n=Number(e.target.value);if(Number.isFinite(n)&&n>0)updateSelected("w",String(dimensionUnit==="px"?n:dimensionUnit==="cm"?n*10*794/pageSize.w:n*794/pageSize.w));}} /></label><label className="field">Height ({dimensionUnit})<input type="number" min="1" step="0.1" value={(dimensionUnit==="px"?selected.h:dimensionUnit==="cm"?selected.h/1123*pageSize.h/10:selected.h/1123*pageSize.h).toFixed(1)} onChange={e => {const n=Number(e.target.value);if(Number.isFinite(n)&&n>0)updateSelected("h",String(dimensionUnit==="px"?n:dimensionUnit==="cm"?n*10*1123/pageSize.h:n*1123/pageSize.h));}} /></label></div>}
      <button className="btn secondary" onClick={arrangeGrid} disabled={!pageItems.length}>Arrange this page as collage</button>
      <label className="field">Copies<input type="number" min="1" max="30" value={photoCopies} onChange={e => setPhotoCopies(e.target.value)} /></label>
      <label className="field">Photo width (mm)<input type="number" min="20" max="100" step="0.1" value={photoWidthMm} onChange={e => setPhotoWidthMm(e.target.value)} /></label>
      <label className="field">Photo height (mm)<input type="number" min="20" max="120" step="0.1" value={photoHeightMm} onChange={e => setPhotoHeightMm(e.target.value)} /></label>
      <button className="btn secondary" onClick={createPhotoSheet} disabled={!selected}>Create passport / ID photo sheet</button>
    </section>
    <p className="status" role="status" aria-live="polite">{busy ? "Files process हो रही हैं… " : ""}{status}</p>
    {restrictedPdfPreview && <div role="presentation" style={{position:"fixed",inset:0,zIndex:9999,background:"#0b1730dd",display:"grid",placeItems:"center",padding:12}}>
      <section role="dialog" aria-modal="true" aria-labelledby="restricted-pdf-title" style={{width:"min(100%,900px)",height:"min(94dvh,1000px)",background:"#f4f6fb",borderRadius:12,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:12,background:"#fff",borderBottom:"1px solid #dce3ef"}}>
          <div><h2 id="restricted-pdf-title" style={{margin:0,fontSize:17,color:"#172033"}}>Password-protected PDF · Preview edits</h2><p style={{margin:"4px 0 0",fontSize:12,color:"#53645a"}}>{restrictedPdfPreview.fileName}</p></div>
          <button type="button" className="btn secondary" onClick={()=>setRestrictedPdfPreview(null)}>Close preview</button>
        </header>
        <p style={{margin:0,padding:"8px 12px",fontSize:12,color:"#6b4d12",background:"#fff7df"}}>{restrictedPdfPreview.reason} Crop and brightness below affect this local preview only. The original PDF is unchanged; export and print remain disabled.</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:6,padding:"8px 12px",background:"#fff",borderBottom:"1px solid #dce3ef"}}>
          {restrictedPdfPreview.pages.map((_,index)=><button key={index} type="button" className={"btn "+(restrictedPreviewPage===index?"":"secondary")} onClick={()=>setRestrictedPreviewPage(index)}>Page {index+1}</button>)}
        </div>
        <div style={{display:"flex",flexWrap:"wrap",alignItems:"end",gap:10,padding:12,background:"#fff",borderBottom:"1px solid #dce3ef"}}>
          <label className="field" style={{minWidth:170,flex:"1 1 220px"}}>Brightness: {restrictedPreviewBrightness}%
            <input aria-label="Password PDF preview brightness" type="range" min="50" max="150" value={restrictedPreviewBrightness} onChange={e=>setRestrictedPreviewBrightness(Number(e.target.value))} />
          </label>
          <label className="field">Left (%)<input aria-label="Crop left percentage" type="number" min="0" max="99" value={restrictedCrop.left} onChange={e=>setRestrictedCrop(old=>({...old,left:e.target.value}))}/></label>
          <label className="field">Top (%)<input aria-label="Crop top percentage" type="number" min="0" max="99" value={restrictedCrop.top} onChange={e=>setRestrictedCrop(old=>({...old,top:e.target.value}))}/></label>
          <label className="field">Width (%)<input aria-label="Crop width percentage" type="number" min="1" max="100" value={restrictedCrop.width} onChange={e=>setRestrictedCrop(old=>({...old,width:e.target.value}))}/></label>
          <label className="field">Height (%)<input aria-label="Crop height percentage" type="number" min="1" max="100" value={restrictedCrop.height} onChange={e=>setRestrictedCrop(old=>({...old,height:e.target.value}))}/></label>
          <button type="button" className="btn" onClick={()=>void applyRestrictedPreviewCrop()}>Apply crop to preview</button>
          <button type="button" className="btn secondary" onClick={()=>setRestrictedCrop({left:"0",top:"0",width:"100",height:"100"})}>Reset crop selection</button>
        </div>
        <div style={{overflow:"auto",padding:12,display:"grid",gap:12,alignContent:"start"}}>
          <img src={restrictedPdfPreview.pages[restrictedPreviewPage]} alt={"PDF page "+(restrictedPreviewPage+1)} style={{display:"block",width:"min(100%,680px)",height:"auto",margin:"0 auto",background:"#fff",boxShadow:"0 2px 12px #17203322",filter:"brightness("+restrictedPreviewBrightness+"%)"}} />
        </div>
      </section>
    </div>}
    {passwordPrompt && <div role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) cancelPdfPassword(); }} style={{position:"fixed",inset:0,zIndex:10000,background:"#10201899",display:"grid",placeItems:"center",padding:16}}>
      <form role="dialog" aria-modal="true" aria-labelledby="pdf-password-title" onSubmit={submitPdfPassword} style={{width:"min(100%,420px)",background:"white",borderRadius:14,padding:22,boxShadow:"0 18px 60px #0005",display:"grid",gap:12}}>
        <h2 id="pdf-password-title" style={{margin:0,fontSize:21,color:"#17251f"}}>Unlock password-protected PDF</h2>
        <p style={{margin:0,color:"#58685e",fontSize:14}}><strong>{passwordPrompt.fileName}</strong></p>
        {passwordPrompt.incorrect && <p role="alert" style={{margin:0,color:"#b42318",fontSize:13}}>Password incorrect. Please try again.</p>}
        <label className="field">PDF password<input autoFocus type="password" autoComplete="off" value={pdfPassword} onChange={e=>setPdfPassword(e.target.value)} placeholder="Enter PDF password" /></label>
        <div style={{display:"flex",justifyContent:"flex-end",gap:8}}><button type="button" className="btn secondary" onClick={cancelPdfPassword}>Cancel</button><button type="submit" className="btn">Unlock PDF</button></div>
        <p className="small" style={{margin:0}}>Password is used locally to open this file and is not saved by this editor.</p>
      </form></div>}
    <div className="print-pages" aria-hidden="true">{pages.map(page => <section className="print-page" key={"print-"+page.id} style={{padding:`${Number(pageMargins.top)||0}mm ${Number(pageMargins.right)||0}mm ${Number(pageMargins.bottom)||0}mm ${Number(pageMargins.left)||0}mm`,boxSizing:"border-box"}}>{items.filter(item => item.pageId === page.id).map(item => <div className="print-item" key={item.id} style={{left:(item.x/794*100)+"%",top:(item.y/1123*100)+"%",width:(item.w/794*100)+"%",height:(item.h/1123*100)+"%"}}><img src={item.src} alt="" style={{filter:`brightness(${item.brightness ?? 100}%) contrast(${item.contrast ?? 100}%) url(#sharpness-${item.sharpness ?? 0})`}} /></div>)}</section>)}</div>
    <div className="workspace">
      <aside className="side">
        <h2>Page setup</h2>
        <label className="field">Page margins
          <select value={marginPreset} onChange={e => {
            const value=e.target.value;
            setMarginPreset(value);
            const presets:Record<string,{top:string;right:string;bottom:string;left:string}> = {
              normal:{top:"25.4",right:"25.4",bottom:"25.4",left:"25.4"},
              narrow:{top:"12.7",right:"12.7",bottom:"12.7",left:"12.7"},
              moderate:{top:"25.4",right:"19.05",bottom:"25.4",left:"19.05"},
              wide:{top:"25.4",right:"50.8",bottom:"25.4",left:"50.8"},
              mirrored:{top:"25.4",right:"25.4",bottom:"25.4",left:"31.75"}
            };
            if(presets[value]) setPageMargins(presets[value]);
          }}>
            <option value="normal">Normal — 1″ (25.4 mm)</option>
            <option value="narrow">Narrow — 0.5″ (12.7 mm)</option>
            <option value="moderate">Moderate</option>
            <option value="wide">Wide</option>
            <option value="mirrored">Mirrored / binding</option>
            <option value="custom">Custom</option>
          </select>
        </label>
        <strong className="small">Custom margins (mm)</strong>
        <div className="margin-grid">
          {(["top","right","bottom","left"] as const).map(side => <label className="field" key={side}>{side[0].toUpperCase()+side.slice(1)}<input type="number" min="0" max="100" step="0.5" value={pageMargins[side]} onChange={e => {setMarginPreset("custom");setPageMargins(old => ({...old,[side]:e.target.value}));}} /></label>)}
        </div>
        <p className="small">Margins are set in millimetres. Choose a preset or enter custom values.</p>
        <p className="small">Original file safe · Editing stays local in this browser.</p>
        {selected && (
          <section className="edit-controls">
            <strong className="small">Image editing</strong>
            {!selected.name.includes("· selected region") && <>
            <div className="edit-grid">
              <label className="field">Crop ratio<select value={cropRatio} onChange={e => { const ratio=e.target.value; setCropRatio(ratio); if(ratio!=="free"){const parts=ratio.split(":").map(Number);const target=parts[0]/parts[1];let width=Number(cropRect.width),height=Number(cropRect.height);if(width/height>target)width=height*target;else height=width/target;setCropRect(old=>({...old,width:String(Math.max(1,Math.min(100,width))),height:String(Math.max(1,Math.min(100,height)))}));}}}><option value="free">Free</option><option value="1:1">1:1 Square</option><option value="3:4">3:4</option><option value="4:5">4:5</option><option value="7:9">Passport 35:45</option><option value="16:9">16:9</option></select></label>
              <label className="field">Left (%)<input type="number" min="0" max="99" value={cropRect.left} onChange={e=>setCropRect(old=>({...old,left:e.target.value}))}/></label>
              <label className="field">Top (%)<input type="number" min="0" max="99" value={cropRect.top} onChange={e=>setCropRect(old=>({...old,top:e.target.value}))}/></label>
              <label className="field">Width (%)<input type="number" min="1" max="100" value={cropRect.width} onChange={e=>setCropRect(old=>({...old,width:e.target.value}))}/></label>
              <label className="field">Height (%)<input type="number" min="1" max="100" value={cropRect.height} onChange={e=>setCropRect(old=>({...old,height:e.target.value}))}/></label>
            </div>
            <button className="btn secondary" onClick={cropSelected}>Apply crop</button>
            <button className="btn" onClick={()=>{setCropRect({left:"0",top:"0",width:"100",height:"100"});setCropMode(false);setStatus("Crop selection cancel कर दी गई।");}}>Cancel crop</button>
            <button className="btn" onClick={extractSelectedRegion}>Extract selected region as editable photo</button>
            </>}
            
          </section>
        )}
      </aside>
      <div className="stage-wrap">
        <div className="stage" ref={stageRef} style={{ width: zoomMode==="fit-page" ? `min(100%, calc((100vh - 340px) * ${pageSize.w/pageSize.h}))` : zoomMode==="fit-width" ? "100%" : `${zoomPercent}%`, aspectRatio: pageSize.w + "/" + pageSize.h }} onWheel={()=>{setDragId(null);setResizeState(null);}}
          onPointerCancel={()=>{setDragId(null);setResizeState(null);setRegionStart(null);setCropMode(false);}}
          onPointerMove={e => {
          if (!stageRef.current) return;
          const rect=stageRef.current.getBoundingClientRect(), sx=794/rect.width, sy=1123/rect.height;
          if(resizeState){
            const dx=(e.clientX-resizeState.startX)*sx, dy=(e.clientY-resizeState.startY)*sy;
            setItems(old=>old.map(i=>{if(i.id!==resizeState.id)return i;let x=resizeState.startItemX,y=resizeState.startItemY,w=resizeState.startW,h=resizeState.startH;const handle=resizeState.handle;
              if(handle.includes("e"))w=Math.max(12,Math.min(794-resizeState.startItemX,resizeState.startW+dx));
              if(handle.includes("s"))h=Math.max(12,Math.min(1123-resizeState.startItemY,resizeState.startH+dy));
              if(handle.includes("w")){w=Math.max(12,Math.min(resizeState.startItemX+resizeState.startW,resizeState.startW-dx));x=resizeState.startItemX+(resizeState.startW-w);}
              if(handle.includes("n")){h=Math.max(12,Math.min(resizeState.startItemY+resizeState.startH,resizeState.startH-dy));y=resizeState.startItemY+(resizeState.startH-h);}
              return {...i,x,y,w,h};}));
            return;
          }
          if(lassoMode && lassoPointsRef.current.length){
            const item=items.find(candidate=>candidate.id===selectedId);
            if(item){const px=Math.max(item.x,Math.min(item.x+item.w,(e.clientX-rect.left)*sx)),py=Math.max(item.y,Math.min(item.y+item.h,(e.clientY-rect.top)*sy));const pts=lassoPointsRef.current,last=pts[pts.length-1];if(Math.hypot(px-last.x,py-last.y)>2){const next=[...pts,{x:px,y:py}];lassoPointsRef.current=next;setLassoPoints(next);}}
            return;
          }
          if(regionStart){
            const item=items.find(candidate=>candidate.id===regionStart.itemId);
            if(!item)return;
            const px=(e.clientX-rect.left)*sx, py=(e.clientY-rect.top)*sy;
            const startLeft=Math.max(0,Math.min(100,(regionStart.startX-item.x)/item.w*100));
            const startTop=Math.max(0,Math.min(100,(regionStart.startY-item.y)/item.h*100));
            const endLeft=Math.max(0,Math.min(100,(px-item.x)/item.w*100));
            const endTop=Math.max(0,Math.min(100,(py-item.y)/item.h*100));
            const left=Math.min(startLeft,endLeft), top=Math.min(startTop,endTop);
            setCropRect({left:String(left),top:String(top),width:String(Math.max(1,Math.abs(endLeft-startLeft))),height:String(Math.max(1,Math.abs(endTop-startTop)))});
            return;
          }
          if(!dragId)return;
          const x=(e.clientX-rect.left)*sx-dragOffsetRef.current.x,y=(e.clientY-rect.top)*sy-dragOffsetRef.current.y;
          setItems(old=>old.map(i=>i.id===dragId?{...i,x:Math.max(0,Math.min(794-i.w,x)),y:Math.max(0,Math.min(1123-i.h,y))}:i));
        }} onPointerUp={()=>{setDragId(null);setResizeState(null);if(lassoMode && lassoPointsRef.current.length){setLassoMode(false);void extractLassoRegion();}if(regionStart){setRegionStart(null);if(cropMode){setCropMode(false);setStatus("Crop area चुना गया है। Apply Crop दबाकर लागू करें या Crop icon से फिर चुनें।");}else{setRegionMode(false);setStatus("चुना हुआ हिस्सा अलग editable layer बनाया जा रहा है…");void extractSelectedRegion();}}}} onPointerLeave={()=>{setDragId(null);setResizeState(null);}}>
          {pageItems.map(item => <div key={item.id} className={"placed " + (selectedId === item.id ? "active " : "") + (selectedIds.includes(item.id) ? "multi" : "")} style={{left:(item.x/794*100)+"%",top:(item.y/1123*100)+"%",width:(item.w/794*100)+"%",height:(item.h/1123*100)+"%"}} onPointerDown={e => { if(e.button!==0)return; e.preventDefault(); if(lassoMode){e.currentTarget.setPointerCapture(e.pointerId);const rect=stageRef.current?.getBoundingClientRect();if(rect){const px=(e.clientX-rect.left)*794/rect.width,py=(e.clientY-rect.top)*1123/rect.height;setSelectedId(item.id);setSelectedIds([item.id]);const first={x:Math.max(item.x,Math.min(item.x+item.w,px)),y:Math.max(item.y,Math.min(item.y+item.h,py))};lassoPointsRef.current=[first];setLassoPoints([first]);}return;} if(cropMode){e.currentTarget.setPointerCapture(e.pointerId);const rect=stageRef.current?.getBoundingClientRect();if(rect){const px=(e.clientX-rect.left)*794/rect.width,py=(e.clientY-rect.top)*1123/rect.height;setSelectedId(item.id);setSelectedIds([item.id]);setRegionStart({itemId:item.id,startX:px,startY:py});setCropRect({left:String(Math.max(0,(px-item.x)/item.w*100)),top:String(Math.max(0,(py-item.y)/item.h*100)),width:"1",height:"1"});}return;} if(regionMode){e.currentTarget.setPointerCapture(e.pointerId);const rect=stageRef.current?.getBoundingClientRect();if(rect){const px=(e.clientX-rect.left)*794/rect.width,py=(e.clientY-rect.top)*1123/rect.height;setSelectedId(item.id);setSelectedIds([item.id]);setRegionStart({itemId:item.id,startX:px,startY:py});setCropRect({left:String(Math.max(0,(px-item.x)/item.w*100)),top:String(Math.max(0,(py-item.y)/item.h*100)),width:"1",height:"1"});}return;} if(e.ctrlKey||e.metaKey||e.shiftKey||e.nativeEvent.ctrlKey||e.nativeEvent.metaKey||e.nativeEvent.shiftKey){setSelectedIds(old=>old.includes(item.id)?old.filter(id=>id!==item.id):[...old,item.id]);setSelectedId(item.id);return;} const rect=stageRef.current?.getBoundingClientRect(); setSelectedId(item.id); setSelectedIds([item.id]); if(rect){const px=(e.clientX-rect.left)*794/rect.width,py=(e.clientY-rect.top)*1123/rect.height;dragOffsetRef.current={x:px-item.x,y:py-item.y};stageRef.current?.setPointerCapture(e.pointerId);setDragId(item.id);} }}>
            {selectedId===item.id && lassoMode && lassoPoints.length>1 && <svg aria-hidden="true" viewBox={`0 0 100 100`} preserveAspectRatio="none" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",overflow:"visible"}}><polyline points={lassoPoints.map(p=>`${(p.x-item.x)/item.w*100},${(p.y-item.y)/item.h*100}`).join(" ")} fill="none" stroke="#e11d48" strokeWidth="1.2" strokeDasharray="2 1" vectorEffect="non-scaling-stroke" /></svg>}
            <img src={item.src} alt={item.name} draggable={false} style={{filter:`brightness(${item.brightness ?? 100}%) contrast(${item.contrast ?? 100}%) url(#sharpness-${item.sharpness ?? 0})`}} />
            {selectedId===item.id && (regionMode || cropRect.left!=="0" || cropRect.top!=="0" || cropRect.width!=="100" || cropRect.height!=="100") && <div aria-hidden="true" style={{position:"absolute",left:cropRect.left+"%",top:cropRect.top+"%",width:cropRect.width+"%",height:cropRect.height+"%",border:"2px dashed #e11d48",background:"#f43f5e22",pointerEvents:"none",boxSizing:"border-box"}} /> }
            {selectedId===item.id && ["nw","n","ne","e","se","s","sw","w"].map(handle=><span key={handle} className={"resize-handle "+handle} onPointerDown={e=>{e.stopPropagation();e.preventDefault();setSelectedId(item.id);setSelectedIds([item.id]);stageRef.current?.setPointerCapture(e.pointerId);setResizeState({id:item.id,handle,startX:e.clientX,startY:e.clientY,startW:item.w,startH:item.h,startItemX:item.x,startItemY:item.y});}} />)}
          </div>)}
          {!pageItems.length && <div style={{position:"absolute",inset:0,display:"grid",placeItems:"center",color:"#829087"}}>इस page पर photos जोड़ें या organizer से move करें</div>}
        </div>
      </div>
      <details className="side-details" open>
        <summary>Editing tools & photo organizer</summary>
        <aside className="side">
        <h2>Smart edit assistant</h2>
        <p className="small">Selected photo/page के लिए natural-language shortcuts. उदाहरण: “brightness 20% बढ़ाओ” या “इस हिस्से को select करो”.</p>
        <form onSubmit={e=>{e.preventDefault();handleAssistantCommand();}} style={{display:"grid",gap:7}}>
          <input aria-label="Edit instruction" value={assistantCommand} onChange={e=>setAssistantCommand(e.target.value)} placeholder="Tell me what to edit…" style={{width:"100%",boxSizing:"border-box",padding:9,border:"1px solid #cbd9ce",borderRadius:7}} />
          <button className="btn" type="submit" disabled={!selected || !assistantCommand.trim()}>Apply instruction</button>
        </form>
        <hr />
        <h2>Photo / page organizer</h2>
        <p className="small">हर thumbnail के checkbox से selection करें। Ctrl/⌘+Click या Shift+Click भी supported है। Ctrl+A से current page की सभी photos select होंगी।</p>
        <button className="btn secondary" onClick={()=>{setSelectedIds(pageItems.map(i=>i.id));setStatus("Current page की सभी photos select हुईं।")}}>Select all on this page</button>
        <button className="btn secondary" onClick={()=>{setSelectedIds([]);setStatus("Selection clear कर दी गई।")}}>Clear selection</button>
        <p className="small">Ctrl+C copy · Ctrl+V paste · Drag photo to position</p>
        <div className="thumbs">{items.map(item => <div key={item.id} className={"thumb "+(selectedIds.includes(item.id)?"chosen":"")} onClick={() => {setSelectedId(item.id);setActivePage(item.pageId);}}>
          <input type="checkbox" aria-label={"Select "+item.name} checked={selectedIds.includes(item.id)} onClick={e=>e.stopPropagation()} onChange={e=>{setActivePage(item.pageId);if(e.target.checked){setSelectedIds(old=>old.includes(item.id)?old:[...old,item.id]);setSelectedId(item.id);}else{setSelectedIds(old=>old.filter(id=>id!==item.id));if(selectedId===item.id){const next=selectedIds.find(id=>id!==item.id);setSelectedId(next||null);}}}} />
          <img src={item.src} alt="" style={{filter:`brightness(${item.brightness ?? 100}%) contrast(${item.contrast ?? 100}%)`}} /><div><strong className="small">{item.name}</strong><div className="small">Page {item.pageId}</div><select aria-label="Assign page" value={item.pageId} onClick={e => e.stopPropagation()} onChange={e => moveToPage(item.id, Number(e.target.value))}>{pages.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
        </div>)}</div>
        {selected && <><hr /><strong className="small">{selected.name}</strong>
          <div className="position-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <label className="field">X (mm)<input type="number" step="0.1" value={(selected.x / 794 * pageSize.w).toFixed(1)} onChange={e => updateSelected("x",String(Number(e.target.value) * 794 / pageSize.w))} /></label>
            <label className="field">Y (mm)<input type="number" step="0.1" value={(selected.y / 1123 * pageSize.h).toFixed(1)} onChange={e => updateSelected("y",String(Number(e.target.value) * 1123 / pageSize.h))} /></label>
            <label className="field">Width (mm)<input type="number" min="1" step="0.1" value={(selected.w / 794 * pageSize.w).toFixed(1)} onChange={e => updateSelected("w",String(Number(e.target.value) * 794 / pageSize.w))} /></label>
            <label className="field">Height (mm)<input type="number" min="1" step="0.1" value={(selected.h / 1123 * pageSize.h).toFixed(1)} onChange={e => updateSelected("h",String(Number(e.target.value) * 1123 / pageSize.h))} /></label>
          </div>

          <button className="btn secondary" onClick={() => moveToPage(selected.id, activePage)}>Move to current page</button>
          <button className="btn secondary" onClick={() => {setClipboardItem({...selected});setStatus("Photo copied. Press Ctrl+V to paste.");}}>Copy (Ctrl+C)</button>
          <button className="btn secondary" onClick={() => {const copy={...selected,id:uid(),name:selected.name+" copy",pageId:activePage,x:Math.min(794-selected.w,selected.x+24),y:Math.min(1123-selected.h,selected.y+24)};setItems(old=>[...old,copy]);setSelectedId(copy.id);}}>Duplicate</button>
          <button className="btn secondary" onClick={deleteItem}>Remove selected</button>
        </>}
        <p className="small">PDF pages are rendered locally in this browser. Crop/rotate create local image copies; brightness/contrast are applied in preview and print. Password-protected PDFs require the correct password. Official passport/visa/PAN photo specifications must be verified against the relevant current form before printing.</p>
        </aside>
      </details>
    </div>
  </main>;
}