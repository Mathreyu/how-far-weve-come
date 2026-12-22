export const PALETTE = {
  ink: '#1b1a2a', night: '#2a2c48', dusk: '#45406b', plum: '#6b4a74', rose: '#a85c6e', coral: '#d9805f',
  amber: '#f0ae62', cream: '#fbe3b0', white: '#fff6dc',
  sky0: '#3d6590', sky1: '#5b8fae', sky2: '#86b7c0', sky3: '#bcd9c8',
  leaf0: '#1f3a36', leaf1: '#2f5a3f', leaf2: '#4f7f42', leaf3: '#86a648', leaf4: '#bfc65e',
  earth0: '#3a2630', earth1: '#5c3a36', earth2: '#865540', earth3: '#b17c50', earth4: '#d6a970',
  stone0: '#3f4152', stone1: '#62677a', stone2: '#8f95a0', stone3: '#c0c2bd',
  thatch0: '#6e5034', thatch1: '#9c7740', thatch2: '#c9a352', thatch3: '#e8cd7c',
  red: '#9c3b3b', blue: '#35558a',
};
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
