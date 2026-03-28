export function rankMatches(matches) {
  return matches.map(match => {
    let score = 1; // Base score
    const titleLower = match.title.toLowerCase();
    
    // Tier 1: India, Pakistan
    if (titleLower.includes('india') || titleLower.includes('pakistan') || titleLower.includes('ind vs') || titleLower.includes('vs ind') || titleLower.includes('pak vs') || titleLower.includes('vs pak')) {
      score += 5;
    }
    
    // Tier 2: Australia, England
    if (titleLower.includes('australia') || titleLower.includes('england') || titleLower.includes('aus vs') || titleLower.includes('vs aus') || titleLower.includes('eng vs') || titleLower.includes('vs eng')) {
      score += 4;
    }
    
    // Tier 3: IPL
    if (titleLower.includes('ipl') || titleLower.includes('indian premier league')) {
      score += 3;
    }
    
    // Tier 4: International
    if (titleLower.includes('t20i') || titleLower.includes('odi') || titleLower.includes('test') || titleLower.includes('world cup')) {
      score += 2;
    }
    
    return { ...match, rankScore: score };
  }).sort((a, b) => b.rankScore - a.rankScore); // Highest first
}
