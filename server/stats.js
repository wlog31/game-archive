export function statistics(users, matches, game = '', mode = '') {
  const records = matches.filter(m => m.game !== 'traitor' && m.status === 'finished' && (!game || m.game === game) && (!mode || m.mode === mode));
  const stats = users.filter(u => u.status === 'approved').map(u => {
    const games = records.filter(m => m.player1 === u.id || m.player2 === u.id);
    const wins = games.filter(m => m.outcome === (m.player1 === u.id ? 'win' : 'loss')).length;
    const draws = games.filter(m => m.outcome === 'draw').length;
    return { id: u.id, nickname: u.nickname, avatar:u.avatar, played: games.length, wins, draws, losses: games.length-wins-draws, rate: games.length ? Math.round(wins/games.length*1000)/10 : 0, points: wins*3+draws };
  }).sort((a,b) => b.points-a.points || b.rate-a.rate || a.nickname.localeCompare(b.nickname,'ko'));
  let rank=0;
  return stats.map(s => ({ ...s, rank: s.played ? ++rank : null }));
}
