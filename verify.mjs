import assert from 'node:assert/strict'
import fs from 'node:fs'
import { reader, read, address } from './network.mjs'
import { lines } from './demo.mjs'
const hashes = JSON.parse(fs.readFileSync('transactions.json'))
const receipts = await Promise.all(
  hashes.map(async (hash) => {
    const tx = await reader.getTransaction({ hash })
    assert.equal(tx.recipient.toLowerCase(), address.toLowerCase())
    const execution = tx.consensus_data.leader_receipt.find(
      (r) => r.mode === 'leader',
    ).execution_result
    assert.equal(tx.txExecutionResultName, 'FINISHED_WITH_RETURN')
    assert.equal(tx.statusName, 'FINALIZED')
    assert.equal(tx.result_name, 'MAJORITY_AGREE')
    assert.equal(execution, 'SUCCESS')
    return { hash, status: tx.statusName, result: tx.result_name, execution }
  }),
)
const tape = await read(1)
assert.deepEqual(tape.lines, lines)
assert.equal(tape.cuts['2-3'].verdict, 'CLEAR')
assert.equal(tape.cuts['2-3'].anchor, 0)
assert.equal(tape.cuts['2-2'].verdict, 'REVERSED')
assert.equal(tape.cuts['2-2'].anchor, 3)
assert.equal(tape.cuts['4-5'].verdict, 'CLEAR')
assert.equal(tape.cuts['4-5'].anchor, 0)
console.log(JSON.stringify({ address, receipts, tape }, null, 2))
