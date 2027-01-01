import test from "node:test";
import assert from "node:assert/strict";
import {parseSheet,rankPanel,columns} from "../src/lib/panelReview.ts";
const entries=["a","b","c"].map(id=>({id,updated_at:"v1"}));
const read=body=>parseSheet(columns+"\n"+body,entries);
test("foreign, repeated, edited and invalid scores fail the entire import",()=>{
  for(const row of ["z,v1,1,2,3,6","a,v2,1,2,3,6","a,v1,1,2,3,9","b,v1,0,2,3,5","a,v1,1,2,3,6\na,v1,1,2,3,6"]) assert.throws(()=>read(row));
});
test("ties, dissent, conflicts and edits",()=>{
  const sheets=[read("a,v1,5,5,5,15\nb,v1,3,3,3,9\nc,v1,5,5,5,15"),read("a,v1,1,1,1,3\nb,v1,3,3,3,9")];
  const rows=rankPanel(entries,sheets,[40,40,20],2);
  assert.deepEqual(rows.map(r=>r.rank),[1,1,null]);
  assert.equal(rows[0].spread,400);
  assert.equal(rankPanel([{id:"b",updated_at:"v2"}],sheets,[40,40,20],1)[0].count,0);
  assert.equal(rankPanel(entries,sheets,[30,40,20],1),null);
});
