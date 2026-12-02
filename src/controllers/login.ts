//importar a biblioteca Express
import express, { Request, Response } from "express";
import bcrypt from "bcrypt";
import * as yup from "yup";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { pool } from "../database";
import { enviarEmailRecuperacao } from "../services/email";
import { limiteRecuperacao, limiteRegistro } from "../middlewares/limite";

// Criar a aplicação Express
const router = express.Router();

// ESQUEMAS DE VALIDAÇÃO
const esquemaLogin = yup.object({
  email: yup.string().required("O e-mail é obrigatório").email("E-mail inválido"),
  senha: yup.string().required("A senha é obrigatória"),
});

const esquemaEsqueci = yup.object({
  email: yup.string().required("O e-mail é obrigatório").email("E-mail inválido"),
});

const esquemaRedefinir = yup.object({
  token: yup.string().required("O token é obrigatório"),
  novaSenha: yup.string().required("A senha é obrigatória").min(6, "A senha deve ter no mínimo 6 caracteres"),
});

const esquemaRegistro = yup.object({
  nome: yup.string().required("O nome é obrigatório").min(3, "O nome deve ter no mínimo 3 caracteres"),
  email: yup.string().required("O e-mail é obrigatório").email("E-mail inválido"),
  senha: yup.string().required("A senha é obrigatória").min(6, "A senha deve ter no mínimo 6 caracteres"),
});

//Criar a rota GET principal
router.get("/", (req: Request, res: Response) => {
  res.send("será que vai dar certo usar o cors para requisição tropa ?????/");
});

// REGISTRO PÚBLICO
router.post("/registro", limiteRegistro, async (req: Request, res: Response) => {
  try {
    await esquemaRegistro.validate(req.body, { abortEarly: false });
  } catch (err: any) {
    return res.status(400).json({ erros: err.errors });
  }

  try {
    const { nome, email, senha } = req.body;

    const senhaCriptografada = await bcrypt.hash(senha, 10);

    // situacao_id fixo = 1 (Ativo). O cliente NÃO escolhe.
    const result = await pool.query(
      "INSERT INTO usuarios (nome, email, senha, situacao_id) VALUES ($1, $2, $3, 1) RETURNING id, nome, email",
      [nome, email, senhaCriptografada]
    );

    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    console.error(err);
    if (err.code === "23505") {
      return res.status(409).json({ erro: "Esse e-mail já está cadastrado" });
    }
    res.status(500).json({ erro: "Erro ao cadastrar usuário" });
  }
});

// LOGIN (rota pública)
router.post("/login", async (req: Request, res: Response) => {
  try {
    await esquemaLogin.validate(req.body, { abortEarly: false });
  } catch (err: any) {
    return res.status(400).json({ erros: err.errors });
  }

  try {
    const { email, senha } = req.body;

    const result = await pool.query(
      "SELECT id, nome, email, senha, situacao_id FROM usuarios WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ erro: "E-mail ou senha inválidos" });
    }

    const usuario = result.rows[0];
    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);

    if (!senhaCorreta) {
      return res.status(401).json({ erro: "E-mail ou senha inválidos" });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" }
    );

    res.json({
      mensagem: "Login realizado com sucesso",
      token,
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao fazer login" });
  }
});

// PEDIR recuperação de senha
router.post("/esqueci-senha", limiteRecuperacao, async (req: Request, res: Response) => {
  try {
    await esquemaEsqueci.validate(req.body, { abortEarly: false });
  } catch (err: any) {
    return res.status(400).json({ erros: err.errors });
  }

  // Mesma resposta sempre, exista ou não o e-mail
  const resposta = { mensagem: "Se o e-mail estiver cadastrado, você receberá as instruções." };

  try {
    const { email } = req.body;

    const result = await pool.query("SELECT id FROM usuarios WHERE email = $1", [email]);
    if (result.rows.length === 0) {
      return res.json(resposta);
    }

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    await pool.query(
      "UPDATE usuarios SET reset_token = $1, reset_expira = NOW() + INTERVAL '15 minutes' WHERE id = $2",
      [tokenHash, result.rows[0].id]
    );

    await enviarEmailRecuperacao(email, token);

    res.json(resposta);
  } catch (err) {
    console.error(err);
    // Mesmo em erro interno não revela se o e-mail existe
    res.json(resposta);
  }
});

// REDEFINIR a senha
router.post("/redefinir-senha", limiteRecuperacao, async (req: Request, res: Response) => {
  try {
    await esquemaRedefinir.validate(req.body, { abortEarly: false });
  } catch (err: any) {
    return res.status(400).json({ erros: err.errors });
  }

  try {
    const { token, novaSenha } = req.body;
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const result = await pool.query(
      "SELECT id FROM usuarios WHERE reset_token = $1 AND reset_expira > NOW()",
      [tokenHash]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ erro: "Token inválido ou expirado" });
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10);

    await pool.query(
      "UPDATE usuarios SET senha = $1, reset_token = NULL, reset_expira = NULL, atualizado_em = NOW() WHERE id = $2",
      [senhaHash, result.rows[0].id]
    );

    res.json({ mensagem: "Senha redefinida com sucesso" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao redefinir senha" });
  }
});

//exportar a instrução da rota
export default router;