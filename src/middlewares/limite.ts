import rateLimit from "express-rate-limit";

export const limiteRecuperacao = rateLimit({
  windowMs: 15 * 60 * 1000, // janela de 15 minutos
  max: 5,                   // 5 tentativas por IP nessa janela
  message: { erro: "Muitas tentativas. Tente novamente em alguns minutos." },
});

export const limiteRegistro = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10,                  // 10 cadastros por IP por hora
  message: { erro: "Muitos cadastros deste IP. Tente novamente mais tarde." },
});