# frozen_string_literal: true

# Independent simulation prototype; not used by the browser game.
# Run: ruby tools/ruby/cyclist.rb
# Test: ruby tools/ruby/cyclist_test.rb (Minitest)
module BrazilCyclingLegends
  class Ciclista
    attr_reader :nome, :equipe, :energia, :velocidade

    def initialize(nome, equipe)
      @nome = nome
      @equipe = equipe
      @energia = 100
      @velocidade = 0
    end

    def pedalar
      return false if @energia < 5

      @velocidade += 5
      @energia -= 5
      true
    end

    def descansar
      @energia = [@energia + 10, 100].min
    end

    def status
      { nome: @nome, equipe: @equipe, energia: @energia, velocidade: @velocidade }
    end
  end
end

if $PROGRAM_NAME == __FILE__
  ciclista = BrazilCyclingLegends::Ciclista.new('João', 'Brasil Racing')
  3.times { ciclista.pedalar }
  puts ciclista.status
end
