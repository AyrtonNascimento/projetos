import { Documento } from './Documento'

export default function Termos() {
  return (
    <Documento titulo="Termos de Uso">
      <h2>1. Sobre a APROVAÊ</h2>
      <p>A APROVAÊ é uma plataforma digital de estudo e preparação para o ENEM, vestibulares e outros processos seletivos, mantida por [razão social, CNPJ e endereço].</p>
      <h2>2. Cadastro</h2>
      <ul>
        <li>Você deve informar dados verdadeiros e mantê-los atualizados.</li>
        <li>A conta é pessoal e intransferível; guarde sua senha em segurança.</li>
        <li>Menores de 12 anos só podem se cadastrar com consentimento de um dos pais ou responsável legal.</li>
        <li>O perfil de professor é destinado a docentes maiores de 18 anos.</li>
      </ul>
      <h2>3. Uso adequado</h2>
      <ul>
        <li>É proibido compartilhar o acesso, copiar em massa o conteúdo ou usá-lo para fins comerciais sem autorização.</li>
        <li>Conteúdos publicados por professores devem respeitar direitos autorais e não podem ser ofensivos ou discriminatórios.</li>
        <li>Contas que violarem estes termos podem ser suspensas.</li>
      </ul>
      <h2>4. Conteúdo e resultados</h2>
      <p>As resoluções e materiais têm finalidade educacional. As estimativas de desempenho e proficiência da APROVAÊ são diagnósticas e experimentais e <strong>não são notas oficiais do INEP</strong>.</p>
      <h2>5. Planos e pagamentos</h2>
      <p>Recursos pagos, valores, renovação e cancelamento serão informados de forma clara antes da contratação, conforme o Código de Defesa do Consumidor.</p>
      <h2>6. Alterações</h2>
      <p>Estes termos podem ser atualizados. Mudanças relevantes serão comunicadas e, quando necessário, solicitaremos novo aceite.</p>
      <h2>7. Contato e foro</h2>
      <p>Dúvidas: [e-mail de contato]. Fica eleito o foro de [comarca], sem prejuízo do foro do domicílio do consumidor.</p>
    </Documento>
  )
}
