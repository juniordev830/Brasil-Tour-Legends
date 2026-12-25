# frozen_string_literal: true

require 'minitest/autorun'
require_relative 'cyclist'

class CyclistTest < Minitest::Test
  def setup
    @cyclist = BrazilCyclingLegends::Ciclista.new('João', 'Brasil Racing')
  end

  def test_initial_state
    assert_equal({ nome: 'João', equipe: 'Brasil Racing', energia: 100, velocidade: 0 }, @cyclist.status)
  end

  def test_pedaling_consumes_energy_and_increases_speed
    assert @cyclist.pedalar
    assert_equal 95, @cyclist.energia
    assert_equal 5, @cyclist.velocidade
  end

  def test_exhaustion_prevents_acceleration
    20.times { @cyclist.pedalar }
    refute @cyclist.pedalar
    assert_equal 0, @cyclist.energia
    assert_equal 100, @cyclist.velocidade
  end

  def test_rest_recovers_energy_without_exceeding_maximum
    @cyclist.pedalar
    @cyclist.descansar
    assert_equal 100, @cyclist.energia
    @cyclist.descansar
    assert_equal 100, @cyclist.energia
  end
end
