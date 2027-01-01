export function normalizeConfig(value,defaults){
  if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Нужен JSON-объект с параметрами.");
  const str=(key,limit,required=false)=>{
    const v=value[key]??defaults[key];if(typeof v!=="string"||v.length>limit||(required&&!v.trim()))throw new Error("Проверьте поле "+key);
    return v.trim();
  };
  const raw=value.phrases??defaults.phrases;
  if(!Array.isArray(raw)||raw.length<1||raw.length>40||raw.some(x=>typeof x!=="string"||!x.trim()||x.length>80))throw new Error("От 1 до 40 фраз, каждая до 80 символов.");
  const palette={};
  for(const key of ["background","rose","light","deep"]){const v=value.palette?.[key]??defaults.palette[key];if(typeof v!=="string"||!/^#[0-9a-f]{6}$/i.test(v))throw new Error("Цвет должен быть в формате #RRGGBB.");palette[key]=v;}
  const num=(key,min,max,integer=false)=>{const v=value.motion?.[key]??defaults.motion[key];if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))throw new Error("Проверьте параметр "+key);return v;};
  return {recipient:str("recipient",80),sender:str("sender",80),headline:str("headline",180,true),subtitle:str("subtitle",140),letter:str("letter",2400,true),phrases:raw.map(x=>x.trim()),palette,motion:{speed:num("speed",.25,2),particles:num("particles",0,350,true),bloomDuration:num("bloomDuration",500,8000,true)}};
}
