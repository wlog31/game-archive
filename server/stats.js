export const multiplayerResults=match=>match.game==='splendor'?JSON.parse(match.settings||'{}').results||[]:[];
export const matchParticipants=match=>match.game==='splendor'?multiplayerResults(match).map(r=>r.id):[match.player1,match.player2].filter(Boolean);
export const playerResult=(match,id)=>match.game==='splendor'?multiplayerResults(match).find(r=>r.id===id)?.outcome:match.player1===id?match.outcome:({win:'loss',loss:'win',draw:'draw'}[match.outcome]);
export function statistics(users, matches, game = '', mode = '') {
  const records = matches.filter(m => m.game !== 'traitor' && m.status === 'finished' && (!game || m.game === game) && (!mode || m.mode === mode));
  const stats = users.filter(u => u.status === 'approved').map(u => {
    const games = records.filter(m => matchParticipants(m).includes(u.id));
    const wins = games.filter(m => playerResult(m,u.id)==='win').length;
    const draws = games.filter(m => playerResult(m,u.id)==='draw').length;
    return { id: u.id, nickname: u.nickname, avatar:u.avatar, played: games.length, wins, draws, losses: games.length-wins-draws, rate: games.length ? Math.round(wins/games.length*1000)/10 : 0, points: wins*3+draws };
  }).sort((a,b) => b.points-a.points || b.rate-a.rate || a.nickname.localeCompare(b.nickname,'ko'));
  let rank=0;
  return stats.map(s => ({ ...s, rank: s.played ? ++rank : null }));
}
