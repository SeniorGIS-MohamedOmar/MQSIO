import { expect, it } from "vitest";
import { assertValidSchema, validateSchema, fieldTypes, type ExtractionSchema } from "./extractionSchema";
const schema: ExtractionSchema = {
  id:"equipment", name:"Equipment / المعدات", rowMeaning:"One equipment unit",
  columns:[
    {id:"serial",label:"Serial Number",type:"text",required:true},
    {id:"power",label:"Power",type:"number",unit:"kW",required:false},
    {id:"condition",label:"Condition",type:"category",categories:["Observed","Unknown"],required:false},
  ],
};
it("accepts a user-defined schema without altering it", () => {
  const before = JSON.stringify(schema);
  expect(validateSchema(schema)).toEqual([]);
  expect(JSON.stringify(schema)).toBe(before);
});
it("rejects duplicate identity and missing row meaning", () => {
  const invalid = {...schema,rowMeaning:" ",columns:[schema.columns[0],schema.columns[0]]};
  expect(validateSchema(invalid).map(x=>x.path)).toEqual(["rowMeaning","columns.1.id"]);
  expect(()=>assertValidSchema(invalid)).toThrow();
});
it("rejects unsafe ids and duplicate category values", () => {
  const invalid: ExtractionSchema = {...schema, columns:[{id:"constructor",label:"Condition",type:"category",required:false,categories:["A"," A "]}]};
  expect(validateSchema(invalid).map(x=>x.path)).toEqual(["columns.0.id","columns.0.categories"]);
});
it.each(fieldTypes)("allows declared field type %s", type => {
  expect(validateSchema({...schema,columns:[{id:"value",label:"Value",type,required:false,...(type==="category"?{categories:["A"]}:{})}]})).toEqual([]);
});
