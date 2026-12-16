import { createClient } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
export const address = '0x15b09Cda5789491b1Ec1D78A2497178109375D3F'
export const reader = createClient({ chain: studionet })
export async function read(key) {
  const value = await reader.readContract({
    address,
    functionName: key ? 'tape' : 'latest',
    args: key ? [String(key)] : [],
    transactionHashVariant: 'latest-final',
  })
  return key ? JSON.parse(value) : Number(value)
}
