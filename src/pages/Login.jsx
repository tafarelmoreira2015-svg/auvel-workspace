import { useContext, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AuthContext } from '../contexts/AuthContext.js';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';

const LoginScreen = () => {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulação de delay de rede
    setTimeout(() => {
      login({ nome: 'Administrador', email: 'admin@auvel.com', role: 'admin' });
      setIsLoading(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="flex justify-center items-center gap-3 mb-4">
            <h1 className="text-4xl font-light tracking-tight text-[#171717]">
              au<span className="font-semibold text-[#547C68]">vel.</span>
            </h1>
          </div>
          <p className="text-[#737373] text-sm uppercase tracking-widest mb-2">Workspace</p>
          <p className="text-[#242424] font-medium">Gestão inteligente e alta performance.</p>
        </div>

        <Card className="shadow-lg shadow-[#E8E7E3]/50">
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="p-3 bg-[#F8F7F4] rounded-lg border border-[#E8E7E3] text-xs text-[#737373] mb-4">
              <span className="font-semibold text-[#B78A48]">Modo Demonstração:</span> Insira qualquer e-mail e senha para acessar o ambiente.
            </div>

            <Input
              label="E-mail Corporativo"
              id="email"
              type="email"
              placeholder="nome@auvel.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Senha"
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              rightIcon={showPassword ? EyeOff : Eye}
              onRightIconClick={() => setShowPassword(!showPassword)}
              required
            />

            <div className="flex justify-between items-center pt-1">
              <label className="flex items-center gap-2 text-sm text-[#737373] cursor-pointer">
                <input type="checkbox" className="rounded border-[#E8E7E3] text-[#547C68] focus:ring-[#547C68]" />
                Lembrar-me
              </label>
              <button type="button" className="text-sm font-medium text-[#547C68] hover:underline">
                Esqueci minha senha
              </button>
            </div>

            <Button type="submit" fullWidth className="mt-4" disabled={isLoading}>
              {isLoading ? 'Autenticando...' : 'Entrar no Workspace'}
            </Button>
          </form>
        </Card>

        <div className="text-center mt-8 text-xs text-[#737373]">
          &copy; {new Date().getFullYear()} auvel. Todos os direitos reservados.
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
