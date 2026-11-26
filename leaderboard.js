const leaderboard = (() => {
	const client = supabase.createClient(leaderboardConfig.url, leaderboardConfig.key)
	const byId = id => document.getElementById(id)
	let player = null
	let gameActive = false

	function updateSession(session) {
		player = session?.user?.email?.match(/^([a-z0-9_-]{2,20})@babymerchant\.invalid$/)?.[1] ?? null
		byId('player-account').hidden = Boolean(player)
		byId('player-session').hidden = !player
		byId('player-signed-in').textContent = player ? 'Signed in as ' + player : ''
		const label = byId('footer-player')
		if (label) label.textContent = player || 'Guest'
		updateSubmit()
	}

	function updateSubmit() {
		const button = byId('leaderboard-submit')
		const score = gameActive ? getNetWorth() : 0
		button.hidden = !player || !gameActive
		button.disabled = !Number.isFinite(score) || score <= 0
	}

	async function refresh() {
		const list = byId('leaderboard-scores')
		const status = byId('leaderboard-status')
		const button = byId('leaderboard-refresh')
		button.disabled = true
		status.textContent = 'Loading scores…'
		try {
			const { data, error } = await client.rpc('top_scores')
			if (error) throw error
			list.replaceChildren()
			for (const entry of data) {
				const item = document.createElement('li')
				item.textContent = entry.username + ' — ' + getDisplayNumber(entry.score) + ' ƀ'
				list.append(item)
			}
			status.textContent = data.length ? '' : 'No scores yet.'
		} catch {
			status.textContent = 'Could not load scores. Try refreshing.'
		} finally {
			button.disabled = false
		}
	}

	async function account(event) {
		event.preventDefault()
		const form = event.currentTarget
		const fields = form.querySelector('fieldset')
		const status = byId('player-message')
		const username = form.elements.username.value.trim().toLowerCase()
		const password = form.elements.password.value
		const register = event.submitter?.value === 'register'
		fields.disabled = true
		status.textContent = register ? 'Creating account…' : 'Signing in…'
		try {
			if (register) {
				const response = await fetch(leaderboardConfig.url + '/functions/v1/register-player', {
					method: 'POST',
					headers: { apikey: leaderboardConfig.key, 'Content-Type': 'application/json' },
					body: JSON.stringify({ username, password }),
				})
				if (!response.ok) throw new Error((await response.json()).error || 'Registration failed.')
			}
			const { error } = await client.auth.signInWithPassword({
				email: username + '@babymerchant.invalid', password,
			})
			if (error) throw error
			form.reset()
			status.textContent = ''
		} catch (error) {
			status.textContent = error.message || 'Could not connect. Try again.'
		} finally {
			fields.disabled = false
		}
	}

	async function submit() {
		const button = byId('leaderboard-submit')
		const status = byId('player-message')
		button.disabled = true
		status.textContent = 'Submitting score…'
		try {
			const { error } = await client.rpc('submit_score', { p_score: getNetWorth() })
			if (error) throw error
			status.textContent = 'Score submitted. Your highest score is kept.'
			await refresh()
		} catch {
			status.textContent = 'Could not submit your score. Try again.'
		} finally {
			updateSubmit()
		}
	}

	function init() {
		byId('player-account').addEventListener('submit', account)
		byId('leaderboard-submit').addEventListener('click', submit)
		byId('leaderboard-refresh').addEventListener('click', refresh)
		byId('player-sign-out').addEventListener('click', async () => {
			const { error } = await client.auth.signOut({ scope: 'local' })
			byId('player-message').textContent = error ? 'Could not sign out. Try again.' : ''
		})
		client.auth.onAuthStateChange((_event, session) => updateSession(session))
	}

	function show() {
		byId('player-message').textContent = ''
		updateSubmit()
		byId('leaderboard-dialog').showModal()
		refresh()
	}

	function start() {
		gameActive = true
		byId('footer-player').textContent = player || 'Guest'
	}

	document.addEventListener('DOMContentLoaded', init)
	return { show, start }
})()
