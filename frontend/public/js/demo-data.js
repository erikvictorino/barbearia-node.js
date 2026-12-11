/* Dados usados somente na prévia, enquanto o back-end não expõe as rotas JSON.
   São os mesmos registros que o banco devolve hoje. */
window.DEMO = {
  me: null,
  fidelidade: { contagemConcluidos: 0, beneficioDisponivel: false },
  servicos: [
    {
      id: 11,
      nome: 'teste',
      preco: 27,
      duracao: 30,
      image: 'https://res.cloudinary.com/ogzqcesy/image/upload/v1789601993/uploads/usgnajskldt1zwi8qzgf.jpg',
    },
    {
      id: 12,
      nome: 'teste2',
      preco: 39,
      duracao: 45,
      image: 'https://res.cloudinary.com/ogzqcesy/image/upload/v1789602019/uploads/waqmqfo21mezgv4wiosi.jpg',
    },
  ],
  produtos: [],
  agendamentos: [],
  horariosOcupados: [],
  admin: {
    agendamentos: [],
    clientes: [],
    pedidos: [],
  },
  flash: '',
}
