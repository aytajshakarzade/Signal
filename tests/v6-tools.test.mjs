import test from 'node:test';
import assert from 'node:assert/strict';
import { createAiRouter } from '../src/ai/providers.mjs';

test('tool-only model response carries the selected function and usage', async () => {
  const tools = [{type:'function', function:{name:'top_content', parameters:{type:'object'}}}];
  const toolCalls = [{type:'function', function:{name:'top_content', arguments:'{}'}}];
  const router = createAiRouter({
    env: { GROQ_API_KEY:'test' },
    fetchImpl: async (_, init) => {
      assert.deepEqual(JSON.parse(init.body).tools, tools);
      return Response.json({choices:[{message:{tool_calls:toolCalls, content:null}}],usage:{total_tokens:21}});
    }
  });
  const result = await router.chat({messages:[{role:'user',content:'top posts'}], tools});
  assert.deepEqual(result.toolCalls, toolCalls);
  assert.equal(result.usage.total_tokens, 21);
});
