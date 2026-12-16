import { createClient, createAccount } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
import fs from 'node:fs'

if (!process.env.SPLICE_KEY)
  throw Error('Supply a funded test account via SPLICE_KEY')
const account = createAccount(process.env.SPLICE_KEY)
const client = createClient({ chain: studionet, account })
const fees = await client.estimateTransactionFees({})
console.log(
  await client.deployContract({
    code: fs.readFileSync('splice.py'),
    args: [],
    fees,
    value: 0n,
  }),
)
