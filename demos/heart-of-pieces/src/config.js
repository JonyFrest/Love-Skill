const hex=/^#[0-9a-f]{6}$/i;
export function normalizeConfig(raw){
  if(!raw||typeof raw!=="object")throw Error("Нет настроек");
  const phrases=raw.phrases;
  if(!Array.isArray(phrases)||!phrases.length||phrases.length>40)throw Error("Нужно от 1 до 40 фраз");
  const seen=new Set(), clean=phrases.map(row=>{
    if(!Array.isArray(row)||row.length!==2||typeof row[0]!=="string"||typeof row[1]!=="string")throw Error("Неверная строка фразы");
    const tag=row[0].trim().toLowerCase(), phrase=row[1].trim();
    if(!/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/.test(tag)||!phrase||phrase.length>120||seen.has(tag))throw Error("Уникальный код языка и фраза до 120 символов");
    seen.add(tag);return [tag,phrase];
  });
  const palette={};for(const k of ["background","primary","accent","text"]){if(!hex.test(raw.palette?.[k]))throw Error("Неверный цвет");palette[k]=raw.palette[k];}
  const primary=seen.has(raw.primary)?raw.primary:clean[0][0];
  const music=["none","gentle-piano","cinematic-ambient","warm-acoustic","user-audio"].includes(raw.music)?raw.music:"none";
  const str=(v,n)=>typeof v==="string"?v.slice(0,n).trim():"";
  return {primary,phrases:clean,palette,recipient:str(raw.recipient,70),sender:str(raw.sender,70),letter:str(raw.letter,6000),music};
}
