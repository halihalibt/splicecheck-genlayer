import '@fontsource/archivo-black/latin-400.css'
import '@fontsource/space-mono/latin-400.css'
import { createClient } from 'genlayer-js'
import { studionet } from 'genlayer-js/chains'
import { read, reader, address } from './network.mjs'
import saved from './evidence.json'

const $ = (id) => document.getElementById(id)
const say = (text) => ($('state').textContent = text)
const wallets = new Set()
window.addEventListener('eip6963:announceProvider', (e) =>
  wallets.add(e.detail.provider),
)
window.dispatchEvent(new Event('eip6963:requestProvider'))
let provider,
  user,
  tape = saved.tape,
  key = 1,
  total = 1,
  left = 2,
  right = 2,
  pivot = 0,
  live = false,
  busy = false
let playback = 0
function stop() {
  playback++
  window.speechSynthesis?.cancel()
  document.body.classList.remove('playing')
  document.querySelector('.speaking')?.classList.remove('speaking')
}
function play(start, end) {
  stop()
  if (!window.speechSynthesis)
    return say('Speech is unavailable in this browser.')
  const session = playback
  document.body.classList.add('playing')
  function speak(i) {
    if (session !== playback) return
    if (i > end) return stop()
    const line = $('lines').children[i - 1]
    line.classList.add('speaking')
    const voice = new SpeechSynthesisUtterance(tape.lines[i - 1])
    voice.lang = 'en-US'
    voice.onend = () => {
      line.classList.remove('speaking')
      speak(i + 1)
    }
    voice.onerror = () => {
      if (session === playback) {
        stop()
        say('Speech unavailable. Check your installed voices.')
      }
    }
    speechSynthesis.speak(voice)
  }
  speak(start)
}
function pick(n) {
  if (pivot) {
    left = Math.min(n, pivot)
    right = Math.max(n, pivot)
    pivot = 0
  } else left = right = pivot = n
  render()
}
function render() {
  stop()
  const cut = tape.cuts[left + '-' + right]
  $('title').textContent = tape.title
  $('number').textContent =
    'TAPE ' + key + ' / ' + total + (tape.closed ? ' • CLOSED' : '')
  $('counter').textContent = [left, right]
    .map((n) => String(n).padStart(2, '0'))
    .join(' — ')
  $('prev').disabled = key <= 1 || busy
  $('next').disabled = key >= total || busy
  $('close').hidden =
    tape.closed || !live || user?.toLowerCase() !== tape.owner.toLowerCase()
  $('history').replaceChildren()
  for (const [slot, review] of Object.entries(tape.cuts)) {
    const button = document.createElement('button')
    button.textContent = slot + ' · ' + review.verdict
    if (review === cut) button.className = 'chosen'
    button.onclick = () => {
      const bounds = slot.split('-').map(Number)
      left = bounds[0]
      right = bounds[1]
      pivot = 0
      render()
    }
    $('history').append(button)
  }
  $('lines').replaceChildren()
  $('scope').replaceChildren()
  tape.lines.forEach((text, i) => {
    const n = i + 1
    for (const id of ['lines', 'scope']) {
      const btn = document.createElement('button')
      btn.onclick = () => pick(n)
      btn.dataset.n = String(n).padStart(2, '0')
      btn.className =
        n >= left && n <= right ? 'on' : n === cut?.anchor ? 'anchor' : ''
      btn.setAttribute('aria-pressed', String(btn.className === 'on'))
      if (id === 'lines') btn.textContent = text
      else {
        btn.ariaLabel = 'Select line ' + n
        for (let j = 0; j < Math.floor(105 / tape.lines.length); j++) {
          const bar = document.createElement('i')
          bar.style.height =
            12 + ((text.charCodeAt(j % text.length) * 17 + j * 7) % 85) + '%'
          btn.append(bar)
        }
      }
      $(id).append(btn)
    }
  })
  const label = document.createElement('b')
  label.textContent = cut
    ? cut.verdict + (cut.anchor ? ' · See line ' + cut.anchor : '')
    : 'Unreviewed cut'
  $('result').replaceChildren(
    label,
    cut?.reason || 'Check whether the excerpt preserves the speaker’s meaning.',
  )
  $('expand').disabled = !cut?.anchor
  $('audit').disabled =
    busy ||
    !live ||
    tape.closed ||
    !!cut ||
    right - left + 1 === tape.lines.length
  $('audit').textContent = cut
    ? 'Cut reviewed ✓'
    : tape.closed
      ? 'Tape closed'
      : right - left + 1 === tape.lines.length
        ? 'Select a shorter cut'
        : 'Check this cut ↗'
  for (const id of ['new', 'refresh', 'close']) $(id).disabled = busy
}
$('expand').onclick = () => {
  const anchor = tape.cuts[left + '-' + right].anchor
  left = Math.min(left, anchor)
  right = Math.max(right, anchor)
  pivot = 0
  render()
}
$('listen').onclick = () => play(left, right)
$('all').onclick = () => play(1, tape.lines.length)
$('stop').onclick = stop
let request = 0
async function sync(id = key) {
  const version = ++request
  const count = await read()
  const data = await read(id)
  if (version !== request) return
  if (!data) throw Error('Tape unavailable')
  if (id !== key) {
    pivot = 0
    left = right = 1
  }
  key = id
  tape = data
  total = count
  live = true
  render()
}
function openTape(id) {
  say('Reading finalized transcript…')
  sync(id)
    .then(() =>
      say(
        'Finalized transcript · ' +
          Object.keys(tape.cuts).length +
          ' reviewed cuts',
      ),
    )
    .catch(() =>
      say(
        'Read interrupted. Showing the last loaded transcript. Use Sync to retry.',
      ),
    )
}
$('prev').onclick = () => openTape(key - 1)
$('next').onclick = () => openTape(key + 1)
$('refresh').onclick = () => openTape(key)
$('new').onclick = () => document.querySelector('dialog').showModal()
$('cancel').onclick = () => document.querySelector('dialog').close()
async function connect() {
  provider ||=
    [...wallets][0] || window.ethereum?.providers?.[0] || window.ethereum
  if (!provider) throw Error('Open in a wallet browser to sign on Studionet.')
  if (!user) provider.on?.('accountsChanged', () => location.reload())
  ;[user] = await provider.request({ method: 'eth_requestAccounts' })
  $('wallet').textContent = user.slice(0, 6) + '…' + user.slice(-4)
  render()
}
$('wallet').onclick = () => connect().catch((e) => say(e.message))
async function watch(job) {
  busy = true
  render()
  $('retry').hidden = true
  $('receipt').href = 'https://explorer-studio.genlayer.com/tx/' + job.hash
  $('receipt').textContent = 'Receipt ↗'
  try {
    for (let i = 0; i < 80; i++) {
      const tx = await reader.getTransaction({ hash: job.hash })
      say(tx.statusName + ' · ' + job.method)
      if (tx.statusName === 'FINALIZED') {
        if (
          tx.result_name !== 'MAJORITY_AGREE' ||
          tx.txExecutionResultName !== 'FINISHED_WITH_RETURN' ||
          tx.consensus_data.leader_receipt.find((r) => r.mode === 'leader')
            .execution_result !== 'SUCCESS'
        ) {
          say(
            'Execution failed. Sync to check ownership, existing cuts and tape status.',
          )
        } else {
          let id = job.key
          if (job.method === 'record') {
            id = await read()
            while (id > 0) {
              const candidate = await read(id)
              if (
                candidate.owner.toLowerCase() === job.owner &&
                candidate.title === job.args[0] &&
                candidate.lines.join('\n') === job.args[1]
              )
                break
              id--
            }
            if (!id) throw Error('Read pending')
          }
          await sync(id)
          if (job.method === 'close' && !tape.closed)
            throw Error('Read pending')
          if (job.method === 'audition') {
            left = Number(job.args[1])
            right = Number(job.args[2])
            pivot = 0
            if (!tape.cuts[left + '-' + right]) throw Error('Read pending')
          }
          say('Finalized · ' + job.method + ' succeeded · Tape ' + id)
        }
        break
      }
      if (['CANCELED', 'UNDETERMINED', 'TIMEOUT'].includes(tx.statusName)) break
      if (i === 79) throw Error('Polling paused')
      await new Promise((done) => setTimeout(done, 5000))
    }
    localStorage.removeItem('splicePending')
    busy = false
    render()
  } catch {
    say('Receipt or state read pending. Resume to retry without signing again.')
    $('retry').hidden = false
    $('retry').onclick = () => watch(job)
  }
}
async function send(method, args) {
  if (busy) return
  busy = true
  request++
  render()
  const id = key
  try {
    say('Waiting for wallet…')
    await connect()
    const chainId = '0xf22f'
    if (Number(await provider.request({ method: 'eth_chainId' })) !== 61999) {
      try {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId }],
        })
      } catch (e) {
        if (e.code !== 4902) throw e
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId,
              chainName: studionet.name,
              nativeCurrency: studionet.nativeCurrency,
              rpcUrls: studionet.rpcUrls.default.http,
            },
          ],
        })
      }
    }
    if (Number(await provider.request({ method: 'eth_chainId' })) !== 61999)
      throw Error('Select Stable Studionet.')
    const client = createClient({ chain: studionet, provider, account: user })
    const fees = await client.estimateTransactionFees({})
    say('Review the fee and sign in your wallet.')
    const hash = await client.writeContract({
      address,
      functionName: method,
      args,
      fees,
      value: 0n,
    })
    const job = {
      hash,
      method,
      key: id,
      args: args.map(String),
      owner: user.toLowerCase(),
    }
    localStorage.setItem('splicePending', JSON.stringify(job))
    say('Submitted · Waiting for consensus')
    await watch(job)
  } catch (e) {
    busy = false
    render()
    say(e.shortMessage || e.message)
  }
}
$('audit').onclick = () =>
  send('audition', [String(key), BigInt(left), BigInt(right)])
$('close').onclick = () => {
  if (confirm('Permanently close this tape to new cuts?'))
    send('close', [String(key)])
}
document.querySelector('form').onsubmit = (e) => {
  e.preventDefault()
  const title = document.querySelector('input').value.trim()
  const lines = document
    .querySelector('textarea')
    .value.trim()
    .split('\n')
    .map((s) => s.trim())
  if (
    !title ||
    lines.length < 3 ||
    lines.length > 16 ||
    lines.some((s) => !s || s.length > 300)
  )
    return alert(
      'Provide a title and 3–16 nonempty lines, each up to 300 characters.',
    )
  document.querySelector('dialog').close()
  send('record', [title, lines.join('\n')])
}
render()
const pending = localStorage.getItem('splicePending')
if (pending) watch(JSON.parse(pending))
else openTape(1)
